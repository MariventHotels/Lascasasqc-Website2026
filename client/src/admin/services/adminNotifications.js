import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import "../styles/adminNotifications.css";

const dialog = Swal.mixin({
  confirmButtonColor: "#B94B18",
  cancelButtonColor: "#77736B",
  background: "#FFFCF7",
  color: "#26392E",
  reverseButtons: true,
  customClass: {
    popup: "lcqc-swal-popup",
    confirmButton: "lcqc-swal-button",
    cancelButton: "lcqc-swal-button",
  },
});

export async function confirmAction(message) {
  const result = await dialog.fire({
    title: "Confirm Action",
    text: message,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Confirm",
    cancelButtonText: "Cancel",
    focusCancel: true,
  });

  return result.isConfirmed;
}

export async function promptAction(message) {
  const result = await dialog.fire({
    title: "Reservation Decision",
    text: message,
    input: "textarea",
    inputPlaceholder: "Enter your reason here...",
    showCancelButton: true,
    confirmButtonText: "Submit",
    cancelButtonText: "Cancel",
    inputValidator: (value) => {
      if (!value?.trim()) {
        return "Please provide a reason.";
      }
    },
  });

  return result.isConfirmed ? result.value : null;
}

export function notifySuccess(message) {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    titleText: String(message),
    showConfirmButton: false,
    showCloseButton: true,
    timer: 4500,
    timerProgressBar: true,
    background: "#FFFCF7",
    color: "#26392E",
  });
}

export function notifyError(message) {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "error",
    titleText: String(message),
    showConfirmButton: false,
    showCloseButton: true,
    timer: 6500,
    timerProgressBar: true,
    background: "#FFFCF7",
    color: "#26392E",
  });
}