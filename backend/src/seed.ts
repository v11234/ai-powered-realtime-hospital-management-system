import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db";
import { clerkClient } from "./lib/auth";
import Invoice from "./models/invoice";
import ActivityLog from "./models/activityLog";
import Notification from "./models/notification";

const DEFAULT_PASSWORD = "Password123!";

interface SeedUserInput {
  name: string;
  email: string;
  password?: string;
  role: "admin" | "doctor" | "nurse" | "patient";
  status: string;
  department?: string;
  specialization?: string;
  gender?: string;
  age?: string;
  bloodgroup?: string;
  medicalHistory?: string;
  admissionReason?: string;
  triageReasoning?: string;
}

const seedUsers: SeedUserInput[] = [
  // Admin
  {
    name: "Vanetti Junior",
    email: "vanettijunior@gmail.com",
    role: "admin",
    status: "active",
    department: "Administration",
    gender: "Male",
  },
  // Doctors
  {
    name: "Dr. Samuel Nkeng",
    email: "samuel.nkeng@medflow.cm",
    role: "doctor",
    status: "active",
    department: "Cardiology",
    specialization: "Interventional Cardiologist",
    gender: "Male",
  },
  {
    name: "Dr. Aminatou Bello",
    email: "aminatou.bello@medflow.cm",
    role: "doctor",
    status: "active",
    department: "Orthopedics & Radiology",
    specialization: "Orthopedic Surgeon",
    gender: "Female",
  },
  // Nurses
  {
    name: "Nurse Clarisse Tchoupo",
    email: "clarisse.tchoupo@medflow.cm",
    role: "nurse",
    status: "active",
    department: "Cardiology",
    gender: "Female",
  },
  {
    name: "Nurse Eric Fon",
    email: "eric.fon@medflow.cm",
    role: "nurse",
    status: "active",
    department: "Emergency",
    gender: "Male",
  },
  // Patients
  {
    name: "Jean-Paul Mbarga",
    email: "jp.mbarga@patient.cm",
    role: "patient",
    status: "admitted",
    gender: "Male",
    age: "48",
    bloodgroup: "O+",
    medicalHistory: "Mild hypertension, managed with amlodipine",
    admissionReason: "Chest tightness and shortness of breath",
    triageReasoning:
      "Assigned to Cardiology based on hypertension history and chest tightness.",
  },
  {
    name: "Marie-Claire Ndongo",
    email: "mc.ndongo@patient.cm",
    role: "patient",
    status: "discharged",
    gender: "Female",
    age: "31",
    bloodgroup: "A+",
    medicalHistory: "No chronic conditions",
    admissionReason: "Right wrist fracture after fall",
    triageReasoning:
      "Assigned to Orthopedics & Radiology for X-ray imaging and casting.",
  },
  {
    name: "Emmanuel Tabi",
    email: "e.tabi@patient.cm",
    role: "patient",
    status: "discharged",
    gender: "Male",
    age: "27",
    bloodgroup: "B+",
    medicalHistory: "Asthma (childhood)",
    admissionReason: "Routine chest X-ray and consultation",
  },
];

async function upsertUser(userInput: SeedUserInput) {
  const userCollection = mongoose.connection.collection("user");
  let existing = await userCollection.findOne({ email: userInput.email });
  let clerkId: string | undefined = existing?.clerkId;

  // If CLERK_SECRET_KEY is configured, also ensure the account exists in Clerk
  if (process.env.CLERK_SECRET_KEY && !clerkId) {
    try {
      const existingClerkUsers = await clerkClient.users.getUserList({
        emailAddress: [userInput.email],
      });
      if (existingClerkUsers.data.length > 0) {
        clerkId = existingClerkUsers.data[0]!.id;
      } else {
        const parts = userInput.name.trim().split(/\s+/);
        const createdClerk = await clerkClient.users.createUser({
          emailAddress: [userInput.email],
          password: userInput.password || DEFAULT_PASSWORD,
          firstName: parts[0] || userInput.name,
          lastName: parts.slice(1).join(" ") || undefined,
          publicMetadata: { role: userInput.role },
        });
        clerkId = createdClerk.id;
      }
    } catch (err: any) {
      console.warn(
        `⚠️ Could not sync ${userInput.email} to Clerk (${err?.errors?.[0]?.message || err?.message}). MongoDB record will still be seeded and auto-linked on first Clerk sign-in.`,
      );
    }
  }

  const now = new Date();
  const updateFields: Record<string, any> = {
    name: userInput.name,
    email: userInput.email,
    role: userInput.role,
    status: userInput.status,
    banned: false,
    emailVerified: true,
    updatedAt: now,
  };
  if (clerkId) updateFields.clerkId = clerkId;
  if (userInput.department) updateFields.department = userInput.department;
  if (userInput.specialization)
    updateFields.specialization = userInput.specialization;
  if (userInput.gender) updateFields.gender = userInput.gender;
  if (userInput.age) updateFields.age = userInput.age;
  if (userInput.bloodgroup) updateFields.bloodgroup = userInput.bloodgroup;
  if (userInput.medicalHistory)
    updateFields.medicalHistory = userInput.medicalHistory;
  if (userInput.admissionReason)
    updateFields.admissionReason = userInput.admissionReason;
  if (userInput.triageReasoning)
    updateFields.triageReasoning = userInput.triageReasoning;

  if (!existing) {
    const inserted = await userCollection.insertOne({
      ...updateFields,
      createdAt: now,
    });
    return await userCollection.findOne({ _id: inserted.insertedId });
  }

  await userCollection.updateOne({ _id: existing._id }, { $set: updateFields });
  return await userCollection.findOne({ _id: existing._id });
}

async function seed() {
  try {
    console.log("🌱 Connecting to MongoDB...");
    await connectDB();

    const createdUsers: Record<string, any> = {};
    for (const u of seedUsers) {
      const doc = await upsertUser(u);
      createdUsers[u.email] = doc;
      console.log(`✅ User ready: ${u.name} (${u.role}) - ${u.email}`);
    }

    const adminUser = createdUsers["vanettijunior@gamil.com"];
    const docCardio = createdUsers["samuel.nkeng@medflow.cm"];
    const docOrtho = createdUsers["aminatou.bello@medflow.cm"];
    const nurseCardio = createdUsers["clarisse.tchoupo@medflow.cm"];
    const nurseEmergency = createdUsers["eric.fon@medflow.cm"];
    const patientAdmitted = createdUsers["jp.mbarga@patient.cm"];
    const patientDischarged = createdUsers["mc.ndongo@patient.cm"];
    const patientPaid = createdUsers["e.tabi@patient.cm"];

    // Assign doctor & nurse to admitted and discharged patients
    const userCollection = mongoose.connection.collection("user");
    await userCollection.updateOne(
      { _id: patientAdmitted._id },
      {
        $set: {
          assignedDoctorId: docCardio._id.toString(),
          assignedDoctorName: docCardio.name,
          assignedNurseId: nurseCardio._id.toString(),
          assignedNurseName: nurseCardio.name,
        },
      },
    );
    await userCollection.updateOne(
      { _id: patientDischarged._id },
      {
        $set: {
          assignedDoctorId: docOrtho._id.toString(),
          assignedDoctorName: docOrtho.name,
          assignedNurseId: nurseEmergency._id.toString(),
          assignedNurseName: nurseEmergency.name,
        },
      },
    );

    // Seed sample invoices in XAF (only if none exist yet)
    const existingInvoices = await Invoice.countDocuments();
    if (existingInvoices === 0) {
      await Invoice.create([
        {
          patientId: patientDischarged._id.toString(),
          status: "draft",
          items: [
            {
              description: "Radiology: Wrist X-Ray Analysis",
              quantity: 1,
              unitPrice: 15000,
              totalPrice: 15000,
            },
            {
              description: "Orthopedic Consultation & Cast",
              quantity: 1,
              unitPrice: 10000,
              totalPrice: 10000,
            },
          ],
          totalAmount: 25000,
        },
        {
          patientId: patientPaid._id.toString(),
          status: "paid",
          fapshiTransId: "FAP-DEMO-202601",
          paymentMedium: "mobile money",
          items: [
            {
              description: "Radiology: Chest X-Ray Analysis",
              quantity: 1,
              unitPrice: 15000,
              totalPrice: 15000,
            },
            {
              description: "General Consultation",
              quantity: 1,
              unitPrice: 5000,
              totalPrice: 5000,
            },
          ],
          totalAmount: 20000,
        },
      ]);
      console.log("✅ Seeded sample XAF invoices (1 ready to pay, 1 paid)");
    } else {
      console.log(`ℹ️ Skipping invoices (${existingInvoices} already exist)`);
    }

    // Seed sample activity logs (only if none exist yet)
    const existingLogs = await ActivityLog.countDocuments();
    if (existingLogs === 0) {
      await ActivityLog.create([
        {
          user: adminUser._id,
          action: "System Initialized",
          details: "Seeded initial hospital staff, patients, and billing data",
        },
        {
          user: docCardio._id,
          action: "Admitted Patient",
          details: `Admitted ${patientAdmitted.name} to Cardiology`,
        },
        {
          user: docOrtho._id,
          action: "Uploaded Lab Result",
          details: `Uploaded Wrist X-Ray for ${patientDischarged.name}`,
        },
      ]);
      console.log("✅ Seeded sample activity logs");
    }

    // Seed sample notifications (only if none exist yet)
    const existingNotifications = await Notification.countDocuments();
    if (existingNotifications === 0) {
      await Notification.create([
        {
          user: adminUser._id,
          title: "Welcome to MedFlow AI",
          message: "Your hospital dashboard is ready with sample staff and patients.",
          type: "system",
          link: "/dashboard",
        },
        {
          user: docCardio._id,
          title: "Patient Assigned",
          message: `You have been assigned to ${patientAdmitted.name}.`,
          type: "assignment",
          link: `/profile/${patientAdmitted._id.toString()}`,
        },
      ]);
      console.log("✅ Seeded sample notifications");
    }

    console.log("\n🎉 Seed completed successfully!");
    console.log("────────────────────────────────────────");
    console.log(`Admin Email:    vanettijunior@gamil.com`);
    console.log(`Password (all): ${DEFAULT_PASSWORD}`);
    console.log("────────────────────────────────────────");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
}

seed();
