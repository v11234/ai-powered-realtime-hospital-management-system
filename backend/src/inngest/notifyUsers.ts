import { getIO } from "../lib/socket";
import Notification from "../models/notification";

export const notifyUsers = async (
     doctorId: string,
  nurseId: string,
  title: string,
  message: string,
  link: string,
  type: "system" | "assignment" | "lab_result" | "alert",
) => {
  // 1. Create DB Notification for the Doctor
  await Notification.create({
    user: doctorId,
    title,
    message,
    type,
    link,
  });

    // 2. Create DB Notification for the Nurse
  await Notification.create({
    user: nurseId,
    title,
    message,
    type,
    link,
  });

  // 3. Emit a Socket event specifically to update their Bell Icon instantly (when Socket.IO is active)
  const io = getIO();
  if (io) {
    io.emit(`new_notification_${doctorId}`);
    io.emit(`new_notification_${nurseId}`);
  }

}