import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/Login.tsx"),
  layout("routes/protected/layout.tsx", [
    route("dashboard", "routes/protected/Dashboard.tsx"),
    route("admins", "routes/protected/Admins.tsx"),
    route("doctors", "routes/protected/Doctors.tsx"),
    route("nurses", "routes/protected/Nurses.tsx"),
    route("patients", "routes/protected/Patients.tsx"),
    route("activities-log", "routes/protected/ActivitiesLog.tsx"),
    route("profile/:id", "routes/protected/Profile.tsx"),
    route("financial-history", "routes/protected/FinancialHistory.tsx"),
    // Pharmacy
    route("pharmacy/inventory", "routes/protected/PharmacyInventory.tsx"),
    route("pharmacy/prescriptions", "routes/protected/PharmacyPrescriptions.tsx"),
    route("pharmacy/dispense", "routes/protected/PharmacyDispense.tsx"),
    // Laboratory
    route("lab/requests", "routes/protected/LabRequests.tsx"),
    route("lab/results", "routes/protected/LabResultsEntry.tsx"),
    // Appointments & Telemedicine
    route("appointments", "routes/protected/Telemedicine.tsx", {
      id: "appointments",
    }),
    route("telemedicine", "routes/protected/Telemedicine.tsx", {
      id: "telemedicine",
    }),
    // Admin Settings
    route("settings/general", "routes/protected/SettingsGeneral.tsx"),
    route("settings/roles", "routes/protected/SettingsRoles.tsx"),
    route("settings/billing", "routes/protected/SettingsBilling.tsx"),
    // MedFlow AI Assistant & Instant Triage
    route("ai-assistant", "routes/protected/AiAssistant.tsx"),
  ]),
] satisfies RouteConfig;
