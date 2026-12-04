import type { Request, Response } from "express";
import HospitalSettings from "../models/settings";
import { logActivity } from "../lib/activity";

export const getSettings = async (_req: Request, res: Response) => {
  try {
    let settings = await HospitalSettings.findOne();
    if (!settings) {
      settings = await HospitalSettings.create({});
    }
    res.json({
      ...settings.toObject(),
      fapshiConfigured: Boolean(
        process.env.FAPSHI_API_USER && process.env.FAPSHI_API_KEY,
      ),
      fapshiEnv: process.env.FAPSHI_ENV || "sandbox",
    });
  } catch (error) {
    console.error("Error fetching settings:", error);
    res.status(500).json({ message: "Failed to fetch hospital settings" });
  }
};

export const updateSettings = async (req: Request, res: Response) => {
  try {
    const {
      hospitalName,
      tagline,
      address,
      phone,
      email,
      currency,
      consultationFee,
      xrayFee,
      labTestFee,
    } = req.body;

    let settings = await HospitalSettings.findOne();
    if (!settings) {
      settings = new HospitalSettings();
    }

    if (hospitalName !== undefined) settings.hospitalName = hospitalName;
    if (tagline !== undefined) settings.tagline = tagline;
    if (address !== undefined) settings.address = address;
    if (phone !== undefined) settings.phone = phone;
    if (email !== undefined) settings.email = email;
    if (currency !== undefined) settings.currency = currency;
    if (consultationFee !== undefined)
      settings.consultationFee = Number(consultationFee);
    if (xrayFee !== undefined) settings.xrayFee = Number(xrayFee);
    if (labTestFee !== undefined) settings.labTestFee = Number(labTestFee);

    await settings.save();

    await logActivity(
      (req as any).user.id,
      "Updated Settings",
      `Updated hospital configuration (${settings.hospitalName})`,
    );

    res.json(settings);
  } catch (error) {
    console.error("Error updating settings:", error);
    res.status(500).json({ message: "Failed to update settings" });
  }
};
