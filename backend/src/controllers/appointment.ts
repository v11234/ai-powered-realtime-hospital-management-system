import type { Request, Response } from "express";
import mongoose from "mongoose";
import Appointment from "../models/appointment";
import { logActivity } from "../lib/activity";

export const getAppointments = async (req: Request, res: Response) => {
  try {
    const currentUser = (req as any).user;
    const filter: Record<string, any> = {};

    if (currentUser.role === "patient") {
      filter.patientId = currentUser.id;
    } else if (currentUser.role === "doctor") {
      filter.doctorId = currentUser.id;
    }

    const appointments = await Appointment.find(filter).sort({
      date: 1,
      time: 1,
    });
    res.json(appointments);
  } catch (error) {
    console.error("Error fetching appointments:", error);
    res.status(500).json({ message: "Failed to fetch appointments" });
  }
};

export const createAppointment = async (req: Request, res: Response) => {
  try {
    const currentUser = (req as any).user;
    const { patientId, doctorId, date, time, reason, isVirtual = true } =
      req.body;

    const targetPatientId =
      currentUser.role === "patient" ? currentUser.id : patientId;

    if (!targetPatientId || !doctorId || !date || !time || !reason) {
      return res.status(400).json({
        message: "Patient, doctor, date, time, and reason are required",
      });
    }

    const userCollection = mongoose.connection.collection("user");
    const patient = await userCollection.findOne({
      _id:
        targetPatientId.length === 24
          ? new mongoose.Types.ObjectId(targetPatientId)
          : (targetPatientId as any),
    });
    const doctor = await userCollection.findOne({
      _id:
        doctorId.length === 24
          ? new mongoose.Types.ObjectId(doctorId)
          : (doctorId as any),
    });

    if (!patient || !doctor) {
      return res.status(404).json({ message: "Patient or Doctor not found" });
    }

    const meetingId = isVirtual
      ? `MedFlow-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
      : undefined;
    const meetingUrl = meetingId ? `https://meet.jit.si/${meetingId}` : undefined;

    const appointment = await Appointment.create({
      patientId: patient._id.toString(),
      patientName: patient.name || patient.email,
      doctorId: doctor._id.toString(),
      doctorName: doctor.name || doctor.email,
      date,
      time,
      reason,
      isVirtual: Boolean(isVirtual),
      meetingId,
      meetingUrl,
      status: "scheduled",
    });

    await logActivity(
      currentUser.id,
      "Booked Appointment",
      `${isVirtual ? "Telemedicine" : "In-person"} appointment for ${patient.name} with ${doctor.name} on ${date} at ${time}`,
    );

    res.status(201).json(appointment);
  } catch (error) {
    console.error("Error creating appointment:", error);
    res.status(500).json({ message: "Failed to create appointment" });
  }
};

export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ["scheduled", "confirmed", "completed", "cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid appointment status" });
    }

    const updated = await Appointment.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true },
    );
    if (!updated) {
      return res.status(404).json({ message: "Appointment not found" });
    }
    res.json(updated);
  } catch (error) {
    console.error("Error updating appointment:", error);
    res.status(500).json({ message: "Failed to update appointment" });
  }
};
