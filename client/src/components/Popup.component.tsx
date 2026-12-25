import {
  type ComponentType,
  type CSSProperties,
  type FC,
  type TouchEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CircleCheck, CircleX, TriangleAlert, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import "../styles/Popup.styles.css";

// utils
import {
  getActivity,
  handOffActivity,
  isActivitySettling,
  subscribeActivity,
} from "../utils/activity.util";
import { followToastPosition } from "../utils/toast-position.util";

// types
type TPopupType = "success" | "warning" | "error" | "activity";
type TPopupState = { type: TPopupType; message: string; title?: string };
type TGlyphProps = { size?: number; strokeWidth?: number };

interface IProps {
  popup: TPopupState;
  isClosing: boolean;
  /** Closes itself after this time, with the exit animation (apps without a provider). */
  autoCloseMs?: number;
  onClose: () => void;
}

/** The spinning glyph of a change being saved (colours in Popup.styles.css). */
const ActivityGlyph: FC<TGlyphProps> = ({ size = 18 }) => (
  <span className="lg-toast__spinner" style={{ width: size, height: size }} />
);

/** Each kind of message: its glyph and its title (colours in Popup.styles.css). */
const POPUP_STYLES: Record<
  TPopupType,
  { icon: ComponentType<TGlyphProps>; titleTranslationKey: string }
> = {
  success: { icon: CircleCheck, titleTranslationKey: "popup.success" },
  warning: { icon: TriangleAlert, titleTranslationKey: "popup.warning" },
  error: { icon: CircleX, titleTranslationKey: "popup.error" },
  activity: { icon: ActivityGlyph, titleTranslationKey: "popup.saving" },
};

/** Upward drag (px) that dismisses the banner. */
const SWIPE_CLOSE_THRESHOLD = 24;
/** Matches the exit animation in Popup.styles.css. */
const EXIT_MS = 220;

const getActivityPhase = () => getActivity().phase;

/**
 * The snackbar of the three apps: a compact Liquid Glass capsule that opens in
 * the navigation row, in the free space between "back" and the actions, so it
 * never covers a floating button (utils/toast-position.util.ts). It shows the
 * coloured glyph of its kind and the message; the generic title ("Done") is
 * only read aloud. Tap it, swipe it up or press × (mouse) to dismiss; it stays
 * while touched. While a change is being saved it shows "Saving…"
 * (ActivitySnackbar); the result then takes the same place without a new
 * drop-in, and a new save closes the previous message.
 */
const Popup: FC<IProps> = ({ popup, isClosing: externallyClosing, autoCloseMs, onClose }) => {
  const { t } = useTranslation();
  const [locallyClosing, setLocallyClosing] = useState(false);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHeld, setIsHeld] = useState(false);
  const isActivity: boolean = popup.type === "activity";
  // The result of a save replaces the "Saving…" capsule in place.
  const [isHandoff] = useState<boolean>(() => !isActivity && isActivitySettling());
  const activityPhase = useSyncExternalStore(subscribeActivity, getActivityPhase);
  const previousActivityPhase = useRef(activityPhase);
  const touchStartY = useRef<number | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const closeCallback = useRef(onClose);
  useLayoutEffect(() => {
    closeCallback.current = onClose;
  }, [onClose]);
  const isClosing = externallyClosing || locallyClosing;

  useLayoutEffect(() => {
    if (!shellRef.current || !toastRef.current) return;
    return followToastPosition(shellRef.current, toastRef.current);
  }, []);

  useLayoutEffect(() => {
    if (isHandoff) handOffActivity();
  }, [isHandoff]);

  useEffect(() => {
    const previous = previousActivityPhase.current;
    previousActivityPhase.current = activityPhase;
    // A new save starts: this message makes room for "Saving…".
    if (!isActivity && activityPhase === "busy" && previous !== "busy") setLocallyClosing(true);
  }, [activityPhase, isActivity]);

  const requestClose = (): void => {
    if (isClosing) return;
    touchStartY.current = null;
    setIsDragging(false);
    setLocallyClosing(true);
  };

  useEffect(() => {
    if (!autoCloseMs || isHeld || isClosing) return;
    const timer = window.setTimeout(() => setLocallyClosing(true), autoCloseMs);
    return () => window.clearTimeout(timer);
  }, [autoCloseMs, isHeld, isClosing]);

  useEffect(() => {
    if (!locallyClosing) return;
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : EXIT_MS;
    const timer = window.setTimeout(() => closeCallback.current(), delay);
    return () => window.clearTimeout(timer);
  }, [locallyClosing]);

  const style = POPUP_STYLES[popup.type];
  const Icon = style.icon;
  const title: string = popup.title || t(style.titleTranslationKey);
  const isPolite: boolean = popup.type === "success" || isActivity;
  const role: "alert" | "status" = isPolite ? "status" : "alert";

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>): void => {
    if (isClosing) return;
    touchStartY.current = event.touches[0].clientY;
    setIsDragging(true);
    setIsHeld(true);
  };
  const handleTouchMove = (event: TouchEvent<HTMLDivElement>): void => {
    if (touchStartY.current === null || isClosing) return;
    const delta = event.touches[0].clientY - touchStartY.current;
    // Up follows the finger; down only stretches a little, like a rubber band.
    setOffset(delta < 0 ? delta : Math.sqrt(delta) * 2);
  };
  const handleTouchEnd = (): void => {
    if (touchStartY.current === null || isClosing) return;
    touchStartY.current = null;
    setIsDragging(false);
    setIsHeld(false);
    if (offset <= -SWIPE_CLOSE_THRESHOLD) {
      requestClose();
      return;
    }
    setOffset(0);
  };
  const handleTouchCancel = (): void => {
    touchStartY.current = null;
    setIsDragging(false);
    setIsHeld(false);
    setOffset(0);
  };

  const surfaceStyle: CSSProperties = {
    translate: `0 ${offset}px`,
    opacity: offset < 0 ? Math.max(0.3, 1 + offset / 120) : 1,
    touchAction: "pan-x",
  };

  return createPortal(
    <div ref={shellRef} className="lg-toast-shell">
      <div
        ref={toastRef}
        role={role}
        aria-live={isPolite ? "polite" : "assertive"}
        aria-atomic="true"
        aria-busy={isActivity || undefined}
        data-tone={popup.type}
        data-titled={Boolean(popup.title) || undefined}
        data-closing={isClosing || undefined}
        data-dragging={isDragging || undefined}
        data-handoff={isHandoff || undefined}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onClick={requestClose}
        onMouseEnter={() => setIsHeld(true)}
        onMouseLeave={() => setIsHeld(false)}
        style={surfaceStyle}
        className="lg-toast"
      >
        <span className="lg-toast__icon" aria-hidden="true">
          <Icon size={16} strokeWidth={2.6} />
        </span>
        <div className="lg-toast__copy">
          <p className="lg-toast__title">{title}</p>
          <p className="lg-toast__message">{popup.message}</p>
        </div>
        <button
          type="button"
          aria-label={t("popup.close")}
          disabled={isClosing}
          onTouchStart={(event) => event.stopPropagation()}
          onTouchEnd={(event) => event.stopPropagation()}
          onClick={requestClose}
          className="lg-toast__close"
        >
          <X size={14} strokeWidth={2.6} />
        </button>
      </div>
    </div>,
    document.body,
  );
};

export default Popup;
