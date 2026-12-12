import { useEffect } from "react";
import {
  notifySuccess,
  notifyError,
} from "./adminNotifications.js";

export function useAdminNotifications(success, error) {
  useEffect(() => {
    if (error) {
      notifyError(error);
    } else if (success) {
      notifySuccess(success);
    }
  }, [success, error]);
}