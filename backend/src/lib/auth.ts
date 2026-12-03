import "dotenv/config";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGO_URI || "");
const db = client.db();

const vercelUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : undefined;

const baseURL =
  process.env.BETTER_AUTH_URL || vercelUrl || "http://localhost:5000";

const trustedOrigins = Array.from(
  new Set(
    [
      process.env.FRONTEND_URL,
      process.env.BETTER_AUTH_URL,
      vercelUrl,
      "http://localhost:5173",
      "http://localhost:5000",
    ].filter((origin): origin is string => Boolean(origin)),
  ),
);

export const auth = betterAuth({
  database: mongodbAdapter(db),
  baseURL,
  trustedOrigins,
  emailAndPassword: { enabled: true },
  plugins: [
    admin({
      defaultRole: "patient",
      // but we are going to work without it since will have a middleware to check permissions based on the role in the session
      adminRole: ["admin", "superadmin"],
    }),
  ],
  user: {
    additionalFields: {
      specialization: {
        type: "string",
        required: false, // Only for doctors
      },
      department: {
        type: "string",
        required: false,
      },
      gender: {
        type: "string",
        required: false,
      },
      bloodgroup: {
        type: "string",
        required: false,
      },
      medicalHistory: {
        type: "string",
        required: false,
      },
      age: {
        type: "string",
        required: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
      },
      prescriptions: {
        type: "string[]",
        required: false,
      },
      appointments: {
        type: "string[]",
      },
    },
  },
});

// more advanced example with role-based access control using the admin plugin
// admin({
//       defaultRole: "patient",
//       // Define the authorized roles for the admin plugin
//       // This allows you to use authClient.admin.setRole() etc.
//       adminRole: ["admin", "superadmin"],

//       // Fine-grained permissions (Statements)
//       // This is helpful if you use auth.api.checkPermission() in your backend
//       roles: {
//         admin: {
//           statements: [{ resource: "all", action: "all" }]
//         },
//         doctor: {
//           statements: [
//             { resource: "patient", action: "read" },
//             { resource: "patient", action: "update" },
//             { resource: "lab_results", action: "all" },
//             { resource: "prescriptions", action: "all" }
//           ]
//         },
//         nurse: {
//           statements: [
//             { resource: "patient", action: "read" },
//             { resource: "vitals", action: "create" },
//             { resource: "lab_results", action: "read" }
//           ]
//         },
//         pharmacist: {
//           statements: [
//             { resource: "prescriptions", action: "read" },
//             { resource: "billing", action: "all" }
//           ]
//         },
//         lab_tech: {
//           statements: [
//             { resource: "lab_results", action: "create" },
//             { resource: "lab_results", action: "update" }
//           ]
//         },
//         patient: {
//           statements: [
//             { resource: "my_profile", action: "read" },
//             { resource: "my_billing", action: "read" }
//           ]
//         }
//       }
//     })
