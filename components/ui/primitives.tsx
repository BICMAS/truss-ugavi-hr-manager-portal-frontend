import React from "react";
import { Loader2, X } from "lucide-react";

export const LoadingState: React.FC<{ message?: string }> = ({
  message = "Loading…",
}) => (
  <div className="tu-card tu-loading">
    <div className="tu-spinner" />
    <p>{message}</p>
  </div>
);

export const EmptyState: React.FC<{ message: string }> = ({ message }) => (
  <div className="tu-card tu-empty">
    <p>{message}</p>
  </div>
);

export const ErrorState: React.FC<{ message: string }> = ({ message }) => (
  <div className="tu-card tu-card-body">
    <div className="tu-alert-error">{message}</div>
  </div>
);

interface ModalProps {
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "md" | "lg";
}

export const Modal: React.FC<ModalProps> = ({
  title,
  onClose,
  children,
  footer,
  size = "md",
}) => (
  <div className="tu-modal-overlay" onClick={onClose}>
    <div
      className={`tu-modal ${size === "lg" ? "tu-modal-lg" : ""}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="tu-modal-header">
        <h3 className="font-bold text-lg">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-white/70 hover:text-white transition"
          aria-label="Close"
        >
          <X size={20} />
        </button>
      </div>
      <div className="tu-modal-body">{children}</div>
      {footer && <div className="tu-modal-footer">{footer}</div>}
    </div>
  </div>
);

interface PageToolbarProps {
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
  actions?: React.ReactNode;
}

export const PageToolbar: React.FC<PageToolbarProps> = ({ search, actions }) => (
  <div className="tu-card-header">
    {search ? (
      <div className="tu-search-wrap w-full sm:w-72">
        <input
          type="text"
          className="tu-input tu-input-with-icon"
          placeholder={search.placeholder ?? "Search…"}
          value={search.value}
          onChange={(e) => search.onChange(e.target.value)}
        />
      </div>
    ) : (
      <div />
    )}
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const Toast: React.FC<{ message: string }> = ({ message }) => (
  <div className="tu-toast">{message}</div>
);

export const ButtonSpinner: React.FC = () => (
  <Loader2 className="w-4 h-4 animate-spin" />
);
