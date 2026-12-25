import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, FileDown, Share } from "lucide-react";
import { tr } from "../i18n";
import {
  canSharePdf,
  createReportFile,
  downloadFile,
  reportName,
  type TReportSource,
} from "../utils/report-file.util";
import DeleteConfirmModal from "./DeleteConfirmModal.component";
import FloatingButton from "./FloatingButton.component";
import Popup from "./Popup.component";
import "../styles/ReportPdf.styles.css";

const isNamed = (error: unknown, name: string) =>
  error instanceof DOMException && error.name === name;

/** Phones, and tablets that show the desktop button: files are saved from the share sheet. */
const SHARE_QUERY = "(max-width: 767px), (pointer: coarse)";

/**
 * The PDF report of the page, beside the "+" in the actions capsule. Phones:
 * "share", with the system sheet (Save to Files, Mail, Print…). Desktop:
 * "download". Always on the page, so nothing moves: disabled without a report.
 *
 * A confirmation comes first, and the file is made while it is open: Safari
 * opens the share sheet only right after a tap.
 */
export default function ReportPdfButton({
  source = null,
}: {
  /** null while the page is loading. */
  source?: TReportSource | null;
}) {
  useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  // The file of the confirmation on screen; null once it is closed.
  const pending = useRef<Promise<File> | null>(null);

  const empty = source != null && source.summary.count === 0;

  const close = () => {
    pending.current = null;
    setIsOpen(false);
  };
  const open = () => {
    if (!source) return;
    const file = createReportFile(source);
    pending.current = file;
    setError("");
    setName(reportName(source.period));
    setSharing(window.matchMedia(SHARE_QUERY).matches && canSharePdf());
    setPreparing(true);
    setIsOpen(true);
    file
      .catch((cause) => {
        if (pending.current !== file) return;
        close();
        setError(
          cause instanceof Error && cause.name === "Error"
            ? cause.message
            : "Impossibile creare il PDF. Riprova.",
        );
      })
      .finally(() => {
        if (pending.current === file || !pending.current) setPreparing(false);
      });
  };
  const confirm = async () => {
    const request = pending.current;
    // A failure is already told by open().
    const file = await request?.catch(() => null);
    if (!file || pending.current !== request) return;
    if (!sharing) {
      downloadFile(file);
      close();
      return;
    }
    try {
      await navigator.share({ files: [file] });
    } catch (cause) {
      // Sheet dismissed, or too long since the tap: the file is ready for the next one.
      if (isNamed(cause, "AbortError") || isNamed(cause, "NotAllowedError")) return;
      downloadFile(file);
    }
    if (pending.current === request) close();
  };

  const labelFor = (action: string) =>
    empty ? `${tr(action)}: ${tr("Nessun movimento da esportare")}` : tr(action);
  const shareLabel = labelFor("Condividi o scarica il PDF");
  const downloadLabel = labelFor("Scarica PDF");
  const button = {
    alwaysVisibleOnMobile: true,
    disabled: !source || empty,
    "aria-haspopup": "dialog",
    onClick: open,
  } as const;
  return (
    <>
      {/* One of the two shows, by width (ReportPdf.styles.css). */}
      <FloatingButton
        {...button}
        className="et-report-share"
        ariaLabel={shareLabel}
        title={shareLabel}
        icon={<Share size={26} strokeWidth={2.1} />}
      />
      <FloatingButton
        {...button}
        className="et-report-download"
        ariaLabel={downloadLabel}
        title={downloadLabel}
        icon={<FileDown size={28} />}
      />
      <DeleteConfirmModal
        tone="info"
        isOpen={isOpen}
        title={tr("Scarica il report")}
        warning={tr("Verrà creato il PDF «{{name}}».", { name })}
        isDeleting={false}
        confirmLabel={tr(sharing ? "Condividi" : "Scarica")}
        confirmIcon={
          preparing ? (
            <span className="et-report-spinner" aria-hidden="true" />
          ) : sharing ? (
            <Share size={17} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Download size={17} strokeWidth={2} aria-hidden="true" />
          )
        }
        onClose={close}
        onConfirm={() => void confirm()}
      />
      {error && (
        <Popup
          key={error}
          popup={{ type: "error", message: tr(error) }}
          isClosing={false}
          autoCloseMs={4000}
          onClose={() => setError("")}
        />
      )}
    </>
  );
}
