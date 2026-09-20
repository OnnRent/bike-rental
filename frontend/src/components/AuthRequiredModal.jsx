import { useNavigate } from "react-router-dom";
import { Icon } from "./Icon";
import "../styles/auth-modal.css";

export function AuthRequiredModal({ open, onClose, title = "Log in required", desc }) {
  const navigate = useNavigate();
  if (!open) return null;

  return (
    <div className="am-overlay" onClick={onClose}>
      <div className="am-modal" onClick={(e) => e.stopPropagation()}>
        <div className="am-head">
          <div className="am-icon">
            <Icon name="lock" size={22} color="#0034A8" />
          </div>
          <div>
            <h4>{title}</h4>
            <span>{desc}</span>
          </div>
        </div>
        <div className="am-actions">
          <button className="am-cancel" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="am-login" type="button" onClick={() => navigate("/login")}>
            <Icon name="user" size={16} color="#FFFFFF" />
            Log in
          </button>
        </div>
      </div>
    </div>
  );
}
