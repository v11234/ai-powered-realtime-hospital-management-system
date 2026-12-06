import type { Request, Response } from "express";
import mongoose from "mongoose";
import { GoogleGenerativeAI } from "@google/generative-ai";
import LabResult from "../models/labResults";
import { inngest } from "../inngest/client";
import { logActivity } from "../lib/activity";

const getModel = (jsonMode = false) => {
  const apiKey = process.env.GEMINI_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_KEY is not configured in backend/.env");
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    ...(jsonMode
      ? { generationConfig: { responseMimeType: "application/json" } }
      : {}),
  });
};

/**
 * POST /api/ai/chat
 * Clinical AI assistant for hospital staff (symptom guidance, drug interactions, notes summary).
 */
export const clinicalAssistantChat = async (req: Request, res: Response) => {
  try {
    const { prompt, patientId } = req.body;
    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ message: "Prompt is required" });
    }

    let patientContext = "";
    if (patientId) {
      const queryId =
        String(patientId).length === 24
          ? new mongoose.Types.ObjectId(String(patientId))
          : patientId;
      const patient = await mongoose.connection
        .collection("user")
        .findOne(
          { _id: queryId as any },
          { projection: { password: 0 } },
        );
      if (patient) {
        patientContext = `\nPatient Context: Name=${patient.name}, Age=${patient.age || "N/A"}, Gender=${patient.gender || "N/A"}, BloodGroup=${patient.bloodgroup || "N/A"}, History=${patient.medicalHistory || "None"}, Status=${patient.status || "N/A"}.\n`;
      }
    }

    const model = getModel(false);
    const fullPrompt = `You are MedFlow AI, a concise clinical decision-support assistant for hospital doctors, nurses, pharmacists, and lab technicians in Cameroon.${patientContext}
Staff Question: ${prompt}

Provide a clear, structured, clinically responsible answer and end with a brief reminder that final decisions belong to the licensed clinician.`;

    const result = await model.generateContent(fullPrompt);
    const reply = result.response.text();

    res.json({ reply });
  } catch (error: any) {
    console.error("AI Assistant Error:", error);
    res
      .status(500)
      .json({ message: error?.message || "Failed to get AI response" });
  }
};

/**
 * POST /api/ai/triage/:patientId
 * Triggers AI triage immediately (and dispatches Inngest event if configured) to match best doctor & nurse.
 */
export const runInstantTriage = async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;
    const { admissionReason } = req.body;

    const collection = mongoose.connection.collection("user");
    const queryId =
      String(patientId).length === 24
        ? new mongoose.Types.ObjectId(String(patientId))
        : patientId;

    const patient = await collection.findOne({ _id: queryId as any });
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    const doctors = await collection
      .find({ role: "doctor", status: "active" })
      .toArray();
    const nurses = await collection
      .find({ role: "nurse", status: "active" })
      .toArray();

    if (doctors.length === 0 || nurses.length === 0) {
      return res.status(400).json({
        message: "At least one active doctor and one active nurse are required for AI triage.",
      });
    }

    const reason =
      admissionReason || patient.admissionReason || patient.medicalHistory || "General Admission";

    // Also fire Inngest event if configured in production/dev
    if (process.env.INNGEST_EVENT_KEY) {
      inngest
        .send({
          name: "patient/admitted",
          data: { patientId: patient._id.toString(), admissionReason: reason },
        })
        .catch(() => {});
    }

    const model = getModel(true);
    const prompt = `
      You are an expert Hospital Triage AI. Match this patient with the best Doctor and Nurse.
      PATIENT: Age: ${patient.age || "N/A"}, Gender: ${patient.gender || "N/A"}, History: ${patient.medicalHistory || "None"}. Issue: ${reason}
      AVAILABLE DOCTORS:
      ${doctors.map((d) => `ID: ${d._id.toString()}, Name: ${d.name}, Spec: ${d.specialization || "General"}, Dept: ${d.department || "General"}`).join("\n")}
      AVAILABLE NURSES:
      ${nurses.map((n) => `ID: ${n._id.toString()}, Name: ${n.name}, Dept: ${n.department || "General"}`).join("\n")}

      Respond ONLY with valid JSON:
      {
        "doctorId": "id",
        "doctorName": "name",
        "nurseId": "id",
        "nurseName": "name",
        "reasoning": "Clinical reasoning for this assignment."
      }
    `;

    const result = await model.generateContent(prompt);
    const cleanJson = result.response
      .text()
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    const aiAssignment = JSON.parse(cleanJson);

    await collection.updateOne(
      { _id: patient._id },
      {
        $set: {
          status: "admitted",
          admissionReason: reason,
          assignedDoctorId: aiAssignment.doctorId,
          assignedDoctorName: aiAssignment.doctorName,
          assignedNurseId: aiAssignment.nurseId,
          assignedNurseName: aiAssignment.nurseName,
          triageReasoning: aiAssignment.reasoning,
        },
      },
    );

    await logActivity(
      (req as any).user.id,
      "AI Triage Completed",
      `Matched ${patient.name} with ${aiAssignment.doctorName} & ${aiAssignment.nurseName}`,
    );

    res.json({ success: true, aiAssignment });
  } catch (error: any) {
    console.error("Instant AI Triage Error:", error);
    res
      .status(500)
      .json({ message: error?.message || "Failed to run AI triage" });
  }
};

/**
 * POST /api/ai/analyze-lab/:labResultId
 * Runs on-demand Gemini Vision / clinical analysis for a lab result.
 */
export const analyzeLabWithAI = async (req: Request, res: Response) => {
  try {
    const { labResultId } = req.params;
    const lab = await LabResult.findById(labResultId);
    if (!lab) {
      return res.status(404).json({ message: "Lab result not found" });
    }

    const model = getModel(false);
    let aiAnalysis = "";

    if (lab.imageUrl && !lab.imageUrl.includes("placehold.co")) {
      const response = await fetch(lab.imageUrl);
      const arrayBuffer = await response.arrayBuffer();
      const imageBase64 = Buffer.from(arrayBuffer).toString("base64");
      const contentType = response.headers.get("content-type") || "image/jpeg";

      const prompt = `You are an expert AI radiologist. Analyze this ${lab.bodyPart} ${lab.testType} image. Provide a structured response:\n1. Key Findings\n2. Potential Abnormalities\n3. Summary.\nKeep it clinical, concise, and end with a disclaimer.`;

      const result = await model.generateContent([
        prompt,
        { inlineData: { data: imageBase64, mimeType: contentType } },
      ]);
      aiAnalysis = result.response.text();
    } else {
      const prompt = `You are a clinical lab AI assistant. Provide a brief structured diagnostic checklist and interpretation guide for a ${lab.testType} (${lab.bodyPart}). End with a clinical disclaimer.`;
      const result = await model.generateContent(prompt);
      aiAnalysis = result.response.text();
    }

    lab.aiAnalysis = aiAnalysis;
    lab.status = "analyzed";
    await lab.save();

    res.json(lab);
  } catch (error: any) {
    console.error("AI Lab Analysis Error:", error);
    res
      .status(500)
      .json({ message: error?.message || "Failed to analyze lab result with AI" });
  }
};
