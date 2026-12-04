import { SetMetadata } from "@nestjs/common";
export const PATIENT_SESSION = "patientSession";
/** Allows patient identity only. Does not authorize access to another user's data. */
export const PatientSession = () => SetMetadata(PATIENT_SESSION, true);
