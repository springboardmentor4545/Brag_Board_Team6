import React from "react";
import { toast } from "react-toastify";

export default function ToastConfirm({ message, onConfirm, onCancel }) {
  return (
    <div className="p-2">
      <p className="font-medium text-gray-800 mb-3">{message}</p>
      <div className="flex gap-3 justify-end">
        <button
          onClick={() => {
            toast.dismiss();
            onCancel && onCancel();
          }}
          className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 text-sm"
        >
          Cancel
        </button>

        <button
          onClick={() => {
            toast.dismiss();
            onConfirm && onConfirm();
          }}
          className="px-3 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-sm"
        >
          Confirm
        </button>
      </div>
    </div>
  );
}
