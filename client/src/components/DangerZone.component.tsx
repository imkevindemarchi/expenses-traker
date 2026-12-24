import type { FC } from "react";
import { useTranslation } from "react-i18next";
import { Trash2, TriangleAlert, X } from "lucide-react";
import { tr } from "../i18n";
import Button from "./Button.component";
import "../styles/DangerZone.styles.css";

/** The inline confirmation: the card turns red and asks again in place. */
interface IConfirm {
  isOpen: boolean;
  title: string;
  description: string;
  /** Label of the red button while confirming (default "Elimina definitivamente"). */
  confirmLabel?: string;
  deletingLabel?: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

interface IProps {
  /** "Elimina spesa", "Elimina categoria"… */
  title: string;
  /** What goes away: "Elimina definitivamente …". */
  description: string;
  /** Label of the red button (default "Elimina"). */
  buttonLabel?: string;
  disabled?: boolean;
  /** Pressing "Elimina": opens the inline confirmation or the page's own sheet. */
  onDelete: () => void;
  /** Ask again inside the card (record sheets); without it the page opens its sheet. */
  confirm?: IConfirm;
  className?: string;
}

/**
 * Deletion of a record, the same on every edit page and sheet of the three apps
 * (copied from Alice & Kevin): a trash tile, the title in the app colour, a red
 * description and the full-width red "Elimina" button; the confirmation opens
 * inside the card.
 */
const DangerZone: FC<IProps> = ({
  title,
  description,
  buttonLabel,
  disabled = false,
  onDelete,
  confirm,
  className = "",
}) => {
  useTranslation();
  const confirming = Boolean(confirm?.isOpen);

  return (
    <section
      className={`danger-zone ${confirming ? "is-confirming" : ""} ${className}`}
      aria-label={title}
    >
      <div className="danger-zone__body">
        <div className="danger-zone__copy">
          <div className="danger-zone__icon" aria-hidden="true">
            {confirming ? (
              <TriangleAlert size={19} strokeWidth={2} />
            ) : (
              <Trash2 size={18} strokeWidth={2} />
            )}
          </div>

          <div className="min-w-0">
            <p className="danger-zone__title">{confirming ? confirm?.title : title}</p>
            <p className="danger-zone__description">
              {confirming ? confirm?.description : description}
            </p>
          </div>
        </div>

        {confirming && confirm ? (
          <div className="danger-zone__actions">
            <Button
              type="button"
              variant="secondary"
              icon={<X size={16} strokeWidth={2} />}
              disabled={confirm.isDeleting}
              onClick={confirm.onCancel}
              className="danger-zone__button"
            >
              {tr("Annulla")}
            </Button>
            <Button
              type="button"
              variant="danger"
              icon={<Trash2 size={16} strokeWidth={2} />}
              disabled={confirm.isDeleting}
              onClick={confirm.onConfirm}
              className="danger-zone__button"
            >
              {confirm.isDeleting
                ? (confirm.deletingLabel ?? tr("Eliminazione…"))
                : (confirm.confirmLabel ?? tr("Elimina definitivamente"))}
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="danger"
            icon={<Trash2 size={16} strokeWidth={2} />}
            disabled={disabled}
            onClick={onDelete}
            className="danger-zone__button danger-zone__button--single"
          >
            {buttonLabel ?? tr("Elimina")}
          </Button>
        )}
      </div>
    </section>
  );
};

export default DangerZone;
