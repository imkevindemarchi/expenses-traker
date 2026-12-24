import { numberFormatter } from "../utils/formatters.util";
import { useTranslation } from "react-i18next";
import DatePicker from "./DatePicker.component";
import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownLeft,
  ArrowDownUp,
  ArrowUpRight,
  Banknote,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers3,
  Save,
  Shapes,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { tr, locale } from "../i18n";
import { lockPageScroll } from "../utils/scroll-lock.util";
import { CurrencyContext, CURRENCIES, CURRENCY_SYMBOLS } from "../contexts/currency.context";
import { api, money } from "../api";
import type { Category, Subcategory, Entry } from "../types";
import Modal from "./Modal.component";
import Button from "./Button.component";
import IconButton from "./IconButton.component";
import ChoiceList from "./ChoiceList.component";
import DangerZone from "./DangerZone.component";
import "../styles/v2/Compose.styles.css";
import "../styles/v2/Expenses.styles.css";
import "../styles/EntryWizard.styles.css";

type EntryForm = {
  kind: "income" | "expense";
  category: string;
  subcategory: string;
  amount: string;
  currency?: string;
  date: string;
};
type TView = "form" | "category" | "subcategory" | "currency";

const KIND_COLOR = { expense: "#ff453a", income: "#30d158" } as const;
/** Same breakpoint as the sheets of Modal: below it the new movement is full screen. */
const FULL_SCREEN_QUERY = "(max-width: 639px)";
const AMOUNT_PATTERN = /^\d{1,7}([.,]\d{1,2})?$/;
const toDateKey = (date: Date | null) =>
  date
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    : "";

/**
 * New / edit movement, as an Alice & Kevin compose sheet: a new movement is
 * a short flow (type → category → subcategory → amount), an existing one a
 * grouped form whose rows open their choices inside the same sheet.
 */
export default function EntryModal({
  initial,
  editing,
  categories,
  subcategories,
  busy,
  onClose,
  onSave,
  onDelete,
  originalConversion,
}: {
  initial: EntryForm;
  editing: boolean;
  categories: Category[];
  subcategories: Subcategory[];
  busy: boolean;
  onClose: () => void;
  onSave: (form: EntryForm) => Promise<void>;
  /** Deletes the movement (edit only), after the inline confirmation. */
  onDelete?: () => void | Promise<void>;
  originalConversion?: Entry["conversion"];
}) {
  useTranslation();
  const currency = useContext(CurrencyContext);
  const [form, setForm] = useState({ ...initial, currency: initial.currency ?? currency });
  const [quote, setQuote] = useState<{
    key: string;
    amountCents: number;
    conversion: NonNullable<Entry["conversion"]>;
  } | null>(null);
  const [quoteError, setQuoteError] = useState<{ key: string; message: string } | null>(null);
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const quoteKey = JSON.stringify([form.amount, form.currency, form.date, currency]);
  const foreign = form.currency !== currency;
  const conversionReady = !foreign || quote?.key === quoteKey;
  useEffect(() => {
    if (!foreign || !AMOUNT_PATTERN.test(form.amount) || !form.date) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api<{ amountCents: number; conversion: NonNullable<Entry["conversion"]> }>(
        "/exchange/preview",
        {
          method: "POST",
          body: { amount: form.amount, currency: form.currency, date: form.date },
          signal: controller.signal,
        },
      )
        .then((result) => {
          if (!controller.signal.aborted) {
            setQuote({ ...result, key: quoteKey });
            setQuoteError(null);
          }
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted)
            setQuoteError({
              key: quoteKey,
              message:
                error instanceof Error
                  ? error.message
                  : "Cambio non disponibile. Riprova tra poco: il movimento non è stato salvato.",
            });
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.amount, form.currency, form.date, currency, foreign, quoteKey, quoteAttempt]);

  // New movement: 0 type · 1 category · 2 subcategory · 3 amount and date.
  const [step, setStep] = useState(0);
  const [chosenKind, setChosenKind] = useState(editing);
  // Choices open inside the sheet ("form" = the grouped form itself).
  const [view, setView] = useState<TView>("form");
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // New movement: the amount gets the focus on its step once the sheet is in
  // place, without the browser scrolling the page under it.
  const amountRef = useRef<HTMLInputElement>(null);
  const amountStep = !editing && step === 3 && view === "form";
  useLayoutEffect(() => {
    if (amountStep) amountRef.current?.focus({ preventScroll: true });
  }, [amountStep]);

  // New movement on phones: a full-screen session like the guided workout of
  // Gym Traker. On larger screens it stays a sheet (Modal). The session locks
  // the page and keeps the focus inside while open; the keyboard slides over
  // it, so "Save" stays at the bottom of the screen.
  const liveRef = useRef<HTMLDivElement>(null);
  const liveTitleId = useId();
  const [fullScreen, setFullScreen] = useState(
    () => !editing && window.matchMedia(FULL_SCREEN_QUERY).matches,
  );
  useEffect(() => {
    if (editing) return;
    const media = window.matchMedia(FULL_SCREEN_QUERY);
    const onChange = () => setFullScreen(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [editing]);
  useEffect(() => {
    if (editing || !fullScreen) return;
    const live = liveRef.current;
    const unlock = lockPageScroll();
    const previousFocus = document.activeElement as HTMLElement | null;
    if (live && !live.contains(document.activeElement)) live.focus({ preventScroll: true });
    return () => {
      unlock();
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [editing, fullScreen]);
  const update = (patch: Partial<EntryForm>) => {
    setForm((value) => ({ ...value, ...patch }));
    setError("");
  };
  const move = (next: number) => {
    setStep(next);
    setView("form");
    setError("");
  };

  const selectedCategory = categories.find((item) => item._id === form.category);
  const selectedSubcategory = subcategories.find((item) => item._id === form.subcategory);
  // Tiles show the first subcategories, so a category is recognised at a glance.
  const subcategoryPreview = (categoryId: string) => {
    const names = subcategories
      .filter((item) => item.category === categoryId)
      .map((item) => item.name);
    return names.length > 2 ? `${names.slice(0, 2).join(", ")}…` : names.join(", ") || undefined;
  };
  const categoryChoices = categories.map((item) => ({
    key: item._id,
    label: item.name,
    description: subcategoryPreview(item._id),
    color: item.color,
    icon: <Shapes size={17} />,
  }));
  const subcategoryChoices = subcategories
    .filter((item) => item.category === form.category)
    .map((item) => ({
      key: item._id,
      label: item.name,
      color: selectedCategory?.color,
      icon: <Layers3 size={17} />,
    }));
  const currencyChoices = CURRENCIES.map((code) => ({
    key: code,
    label: tr(`currency.${code}`),
    description: code,
    icon: <span className="text-[13px] font-semibold">{CURRENCY_SYMBOLS[code]}</span>,
  }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!editing && step < 3) return;
    if (!conversionReady) return;
    const amount = Number(form.amount.replace(",", "."));
    if (
      !AMOUNT_PATTERN.test(form.amount) ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > 1000000
    ) {
      setError("Inserisci un importo tra 0,01 e 1.000.000, con massimo due decimali.");
      return;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(form.date) ||
      !Number.isFinite(Date.parse(form.date + "T12:00:00Z")) ||
      new Date(form.date + "T12:00:00Z").toISOString().slice(0, 10) !== form.date
    ) {
      setError("Data non valida.");
      return;
    }
    if (
      !selectedCategory ||
      !form.subcategory ||
      !subcategories.some(
        (item) => item._id === form.subcategory && item.category === form.category,
      )
    ) {
      if (!editing) move(1);
      else setView(selectedCategory ? "subcategory" : "category");
      setError("Seleziona una categoria valida.");
      return;
    }
    await onSave(form);
  };

  const kindStyle = { "--kind-color": KIND_COLOR[form.kind] } as CSSProperties;
  const canSave =
    !busy &&
    conversionReady &&
    Boolean(form.category) &&
    Boolean(form.subcategory) &&
    categories.length > 0;

  const amountField = (
    <label className="et-amount" style={kindStyle}>
      <span className="sr-only">{tr("Importo {{currency}}", { currency: form.currency })}</span>
      <input
        id={editing ? "entry-edit-amount" : "entry-amount"}
        inputMode="decimal"
        autoComplete="off"
        ref={amountRef}
        placeholder={numberFormatter(locale(), { minimumFractionDigits: 2 }).format(0)}
        value={form.amount}
        // Full screen: the field is as wide as the figure, so the currency sits
        // right beside it (Safari has no field-sizing yet).
        style={
          fullScreen && !editing
            ? { width: `${Math.max((form.amount || "0,00").length, 1) + 0.2}ch` }
            : undefined
        }
        disabled={busy}
        aria-invalid={Boolean(error) || undefined}
        onChange={(event) => {
          const next = event.target.value.replace(/[^\d.,]/g, "");
          if (next === "" || /^\d{0,7}([.,]\d{0,2})?$/.test(next)) update({ amount: next });
        }}
      />
      <span className="et-amount__currency">
        {CURRENCY_SYMBOLS[form.currency] ?? form.currency}
      </span>
    </label>
  );

  const conversionNote = (
    <>
      {foreign && (
        <div className="et-conversion" role="status" aria-live="polite">
          {quote?.key === quoteKey ? (
            <>
              <strong>
                {tr("Verranno registrati {{amount}}", {
                  amount: money(quote.amountCents, currency),
                })}
              </strong>
              <span>
                {tr("Cambio del {{date}}: 1 {{from}} = {{rate}} {{to}}", {
                  date: quote.conversion.rateDate,
                  from: form.currency,
                  to: currency,
                  rate: numberFormatter(locale(), { maximumFractionDigits: 6 }).format(
                    quote.conversion.rate,
                  ),
                })}
              </span>
              <span>
                {tr("Tasso di riferimento BCE. La conversione resta fissata al salvataggio.")}
              </span>
            </>
          ) : quoteError?.key === quoteKey ? (
            <>
              <span className="ios-compose__error">{tr(quoteError.message)}</span>
              <button
                type="button"
                className="ios-group__action justify-self-start"
                disabled={busy}
                onClick={() => {
                  setQuoteError(null);
                  setQuoteAttempt((attempt) => attempt + 1);
                }}
              >
                {tr("Riprova")}
              </button>
            </>
          ) : (
            <span>
              {tr(
                form.amount
                  ? "Recupero del cambio…"
                  : "Inserisci un importo per vedere la conversione.",
              )}
            </span>
          )}
        </div>
      )}
      {editing && originalConversion && !foreign && (
        <p className="ios-compose__footnote">
          {tr("Importo originale: {{amount}} · cambio del {{date}}", {
            amount: money(originalConversion.originalCents, originalConversion.from),
            date: originalConversion.rateDate,
          })}
        </p>
      )}
    </>
  );

  /** A grouped row that opens one of the choices inside the sheet. */
  const choiceRow = (
    target: TView,
    label: string,
    value: string | undefined,
    icon: ReactNode,
    color: string | undefined,
    disabled = false,
  ) => (
    <button
      type="button"
      className="ios-compose__row"
      style={{ "--row-color": color } as CSSProperties}
      disabled={busy || disabled}
      onClick={() => setView(target)}
    >
      <span className="ios-compose__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="ios-compose__copy">
        <strong>{label}</strong>
        <span>{value ?? tr("Seleziona")}</span>
      </span>
      <ChevronRight size={17} className="ios-compose__chevron" aria-hidden="true" />
    </button>
  );

  const choiceView =
    view === "category" ? (
      <ChoiceList
        title={tr("Categoria")}
        choices={categoryChoices}
        value={form.category}
        searchPlaceholder={tr("Cerca categoria…")}
        emptyText={tr("Crea prima una categoria dalla pagina Management.")}
        onChoose={(key) => {
          update({ category: key, subcategory: key === form.category ? form.subcategory : "" });
          setView(key === form.category ? "form" : "subcategory");
        }}
      />
    ) : view === "subcategory" ? (
      <ChoiceList
        title={tr("Sottocategoria")}
        choices={subcategoryChoices}
        value={form.subcategory}
        searchPlaceholder={tr("Cerca sottocategoria…")}
        onChoose={(key) => {
          update({ subcategory: key });
          setView("form");
        }}
      />
    ) : view === "currency" ? (
      <ChoiceList
        title={tr("Valuta del movimento")}
        choices={currencyChoices}
        value={form.currency}
        searchable={false}
        onChoose={(key) => {
          update({ currency: key });
          setView("form");
        }}
      />
    ) : null;

  const detailsGroup = (
    <>
      <div className="ios-compose__field">
        <DatePicker
          id={editing ? "entry-edit-date" : "entry-date"}
          label={tr("Data")}
          value={form.date ? new Date(form.date + "T12:00:00") : null}
          disabled={busy}
          onChange={(date) => update({ date: toDateKey(date) })}
        />
      </div>
      <div className="ios-compose__group">
        <p className="ios-compose__header">{tr("Valuta del movimento")}</p>
        <div className="ios-compose__list">
          {choiceRow(
            "currency",
            tr(`currency.${form.currency}`),
            form.currency,
            <Banknote size={17} />,
            "#8e8e93",
          )}
        </div>
        {conversionNote}
      </div>
    </>
  );

  /** Expense or income: two Control Center toggles (Alice & Kevin recording device). */
  const kindPicker = (
    selected: EntryForm["kind"] | null,
    onPick: (kind: EntryForm["kind"]) => void,
  ) => (
    <div className="et-kind-picker" role="group" aria-label={tr("Tipo")}>
      {(["expense", "income"] as const).map((kind) => (
        <button
          type="button"
          key={kind}
          className="et-kind-toggle"
          data-kind={kind}
          aria-pressed={selected === kind}
          disabled={busy}
          onClick={() => onPick(kind)}
        >
          <span className="et-kind-toggle__icon" aria-hidden="true">
            {kind === "expense" ? (
              <ArrowUpRight size={22} strokeWidth={2} />
            ) : (
              <ArrowDownLeft size={22} strokeWidth={2} />
            )}
          </span>
          <span className="et-kind-toggle__label">
            {tr(kind === "expense" ? "Spesa" : "Entrata")}
          </span>
          <span className="et-kind-toggle__state">
            {tr(
              kind === "expense" ? "Acquisti, bollette e uscite" : "Stipendio, rimborsi e incassi",
            )}
          </span>
        </button>
      ))}
    </div>
  );

  const errorNote = error && (
    <p className="ios-compose__error" role="alert">
      {tr(error)}
    </p>
  );

  if (editing)
    return (
      <Modal
        isOpen
        title={tr(form.kind === "expense" ? "Modifica spesa" : "Modifica entrata")}
        maxWidth="lg"
        isClosable={!busy}
        closeOnBackdropClick={!busy}
        onClose={onClose}
        footer={
          <div className="modal-record-actions flex w-full flex-col gap-3">
            {view !== "form" ? (
              <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:gap-3">
                <Button variant="secondary" disabled={busy} onClick={() => setView("form")}>
                  <ChevronLeft size={17} strokeWidth={2} />
                  <span>{tr("Indietro")}</span>
                </Button>
              </div>
            ) : (
              // Same footer as the note details of Alice & Kevin.
              <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:gap-3">
                <Button variant="secondary" disabled={busy} onClick={onClose}>
                  <X size={17} strokeWidth={2} />
                  <span>{tr("Annulla")}</span>
                </Button>
                <Button type="submit" form="entry-edit" disabled={!canSave}>
                  {busy ? null : <Save size={17} strokeWidth={2} />}
                  <span>{tr(busy ? "Salvataggio…" : "Salva")}</span>
                </Button>
              </div>
            )}
          </div>
        }
      >
        <form id="entry-edit" onSubmit={submit} noValidate aria-busy={busy} className="ios-compose">
          {view !== "form" ? (
            choiceView
          ) : (
            <>
              {kindPicker(form.kind, (kind) => update({ kind }))}
              {amountField}
              <div className="ios-compose__group">
                <p className="ios-compose__header">{tr("Categoria")}</p>
                <div className="ios-compose__list">
                  {choiceRow(
                    "category",
                    tr("Categoria"),
                    selectedCategory?.name,
                    <Shapes size={17} />,
                    selectedCategory?.color,
                  )}
                  {choiceRow(
                    "subcategory",
                    tr("Sottocategoria"),
                    selectedSubcategory?.name,
                    <Layers3 size={17} />,
                    selectedCategory?.color,
                    !form.category,
                  )}
                </div>
              </div>
              {detailsGroup}
              {onDelete && (
                <DangerZone
                  title={tr(form.kind === "expense" ? "Elimina spesa" : "Elimina entrata")}
                  description={tr("Elimina definitivamente questo movimento.")}
                  disabled={busy}
                  onDelete={() => setConfirmingDelete(true)}
                  confirm={{
                    isOpen: confirmingDelete,
                    title: tr("Conferma eliminazione"),
                    description: tr("Il movimento verrà eliminato definitivamente."),
                    isDeleting: busy,
                    onCancel: () => setConfirmingDelete(false),
                    onConfirm: () => void onDelete(),
                  }}
                />
              )}
            </>
          )}
          {errorNote}
        </form>
      </Modal>
    );

  const steps = ["Tipo", "Categoria", "Sottocategoria", "Importo"].map((label) => tr(label));
  const expense = form.kind === "expense";
  // Guided steps: each one asks a single question in a large title.
  const stepTitle = [
    tr("Che movimento vuoi registrare?"),
    tr(expense ? "Su cosa hai speso?" : "Da dove arriva l'entrata?"),
    tr("Scegli la sottocategoria"),
    tr(expense ? "Quanto hai speso?" : "Quanto hai incassato?"),
  ][step];
  const heading =
    step === 0 ? tr("Nuovo movimento") : tr(expense ? "Nuova spesa" : "Nuova entrata");
  const stepCount =
    step === 0
      ? undefined
      : tr("Passo {{current}} di {{total}}", { current: step + 1, total: steps.length });
  const goBack = () => (view !== "form" ? setView("form") : move(step - 1));
  const canGoBack = step > 0 || view !== "form";

  /** The choices made so far, as chips: tapping one goes back to its step. */
  const trail = (
    <div className="et-trail" role="group" aria-label={tr("Scelte fatte")}>
      <button
        type="button"
        className="et-trail__chip"
        style={{ "--chip-color": KIND_COLOR[form.kind] } as CSSProperties}
        disabled={busy}
        onClick={() => move(0)}
      >
        <span className="et-trail__icon" aria-hidden="true">
          {expense ? (
            <ArrowUpRight size={13} strokeWidth={2.6} />
          ) : (
            <ArrowDownLeft size={13} strokeWidth={2.6} />
          )}
        </span>
        {tr(expense ? "Spesa" : "Entrata")}
      </button>
      {step > 1 && selectedCategory && (
        <button
          type="button"
          className="et-trail__chip"
          style={{ "--chip-color": selectedCategory.color } as CSSProperties}
          disabled={busy}
          onClick={() => move(1)}
        >
          <span className="et-trail__dot" aria-hidden="true" />
          {selectedCategory.name}
        </button>
      )}
      {step > 2 && selectedSubcategory && (
        <button
          type="button"
          className="et-trail__chip"
          style={{ "--chip-color": selectedCategory?.color } as CSSProperties}
          disabled={busy}
          onClick={() => move(2)}
        >
          <Layers3 size={13} strokeWidth={2.4} className="et-trail__glyph" aria-hidden="true" />
          {selectedSubcategory.name}
        </button>
      )}
      {step < 3 && <span className="et-trail__next">{steps[step]}</span>}
    </div>
  );

  const progress = step > 0 && (
    <div className="et-wizard__progress">
      <div
        className="ios-compose__steps et-step-dots"
        style={{ "--step-color": KIND_COLOR[form.kind] } as CSSProperties}
        role="progressbar"
        aria-label={tr("Passaggi del movimento")}
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={step + 1}
      >
        {steps.map((label, index) => (
          <button
            key={label}
            type="button"
            className="ios-compose__step"
            data-state={index < step ? "done" : index === step ? "current" : undefined}
            aria-label={label}
            disabled={busy || index > step}
            onClick={() => move(index)}
          />
        ))}
      </div>
      {trail}
    </div>
  );

  /** Expense or income: two large rows, like the first choice of an iOS setup. */
  const kindRows = (
    <div className="et-kind-rows" role="group" aria-label={tr("Tipo")}>
      {(["expense", "income"] as const).map((kind) => {
        const selected = chosenKind && form.kind === kind;
        return (
          <button
            type="button"
            key={kind}
            className="et-kind-row"
            style={{ "--kind-color": KIND_COLOR[kind] } as CSSProperties}
            aria-pressed={selected}
            disabled={busy}
            onClick={() => {
              update({ kind });
              setChosenKind(true);
              move(1);
            }}
          >
            <span className="et-kind-row__icon" aria-hidden="true">
              {kind === "expense" ? (
                <ArrowUpRight size={28} strokeWidth={2.4} />
              ) : (
                <ArrowDownLeft size={28} strokeWidth={2.4} />
              )}
            </span>
            <span className="et-kind-row__copy">
              <strong>{tr(kind === "expense" ? "Spesa" : "Entrata")}</strong>
              <span>
                {tr(
                  kind === "expense"
                    ? "Acquisti, bollette e uscite"
                    : "Stipendio, rimborsi e incassi",
                )}
              </span>
            </span>
            <span className="et-kind-row__go" aria-hidden="true">
              {selected ? (
                <Check size={16} strokeWidth={3} />
              ) : (
                <ChevronRight size={17} strokeWidth={2.6} />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );

  const hint =
    step === 1 && categoryChoices.length > 0
      ? tr("Tocca una categoria per continuare")
      : step === 2 && subcategoryChoices.length > 0
        ? tr("Tocca una sottocategoria per continuare")
        : null;

  /** The content of the current step, shared by the full screen and the sheet. */
  const stepBody = (
    <>
      {step === 0 ? (
        <div className="et-kind-hero">
          <span className="et-kind-hero__glyph" aria-hidden="true">
            <ArrowDownUp size={34} strokeWidth={2.2} />
          </span>
          <h3 className="et-step-title">{stepTitle}</h3>
          <p>{tr("Ogni movimento, al posto giusto.")}</p>
        </div>
      ) : (
        view === "form" && <h3 className="et-step-title">{stepTitle}</h3>
      )}
      {step === 0 && kindRows}
      {step === 1 && (
        <ChoiceList
          title={tr("Categoria")}
          hideHeader
          advance
          layout="tiles"
          searchPosition={fullScreen ? "bottom" : "top"}
          choices={categoryChoices}
          value={form.category}
          searchPlaceholder={tr("Cerca categoria…")}
          emptyText={tr("Crea prima una categoria dalla pagina Management.")}
          onChoose={(key) => {
            update({
              category: key,
              subcategory: key === form.category ? form.subcategory : "",
            });
            move(2);
          }}
        />
      )}
      {step === 2 && (
        <ChoiceList
          title={tr("Sottocategoria")}
          hideHeader
          advance
          layout={fullScreen ? "list" : "tiles"}
          searchPosition={fullScreen ? "bottom" : "top"}
          choices={subcategoryChoices}
          value={form.subcategory}
          searchPlaceholder={tr("Cerca sottocategoria…")}
          onChoose={(key) => {
            update({ subcategory: key });
            move(3);
          }}
        />
      )}
      {step === 3 &&
        (view !== "form" ? (
          choiceView
        ) : (
          <>
            {amountField}
            {detailsGroup}
          </>
        ))}
      {errorNote}
    </>
  );
  const saveLabel = tr(busy ? "Salvataggio…" : expense ? "Salva spesa" : "Salva entrata");
  const saving = step === 3 && view === "form";

  // Tablets and desktop: the guided steps inside the sheet.
  if (!fullScreen)
    return (
      <Modal
        isOpen
        title={heading}
        description={stepCount}
        maxWidth="lg"
        isClosable={!busy}
        onClose={onClose}
        footer={
          <>
            {canGoBack ? (
              <Button variant="secondary" disabled={busy} onClick={goBack}>
                <ChevronLeft size={17} strokeWidth={2} />
                <span>{tr("Indietro")}</span>
              </Button>
            ) : (
              <Button variant="secondary" disabled={busy} onClick={onClose}>
                {tr("Annulla")}
              </Button>
            )}
            {saving && (
              <Button type="submit" form="entry-wizard" disabled={!canSave}>
                <Check size={17} strokeWidth={2.4} />
                <span>{saveLabel}</span>
              </Button>
            )}
          </>
        }
      >
        <form
          id="entry-wizard"
          onSubmit={submit}
          noValidate
          aria-busy={busy}
          className="ios-compose et-wizard"
          data-step={view === "form" ? step : undefined}
        >
          {progress}
          {stepBody}
          {hint && <p className="et-step-hint">{hint}</p>}
        </form>
      </Modal>
    );

  // The session takes the colour of the kind being recorded (expense or
  // income) and keeps it through every step, whatever category is chosen.
  const accent = step === 0 ? undefined : KIND_COLOR[form.kind];
  const onLiveKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && !busy) {
      event.stopPropagation();
      if (canGoBack) goBack();
      else onClose();
      return;
    }
    if (event.key !== "Tab" || !liveRef.current) return;
    const focusable = Array.from(
      liveRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === liveRef.current)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      ref={liveRef}
      className="et-live"
      role="dialog"
      aria-modal="true"
      aria-labelledby={liveTitleId}
      tabIndex={-1}
      style={{ "--row-color": accent } as CSSProperties}
      onKeyDown={onLiveKeyDown}
    >
      <div className="et-live__inner">
        <header className="et-live__bar">
          {canGoBack ? (
            <IconButton
              className="et-live__bar-button"
              ariaLabel={tr("Indietro")}
              disabled={busy}
              onClick={goBack}
            >
              <ChevronLeft size={20} strokeWidth={2.4} />
            </IconButton>
          ) : (
            <span aria-hidden="true" />
          )}
          <div className="et-live__heading">
            <div className="et-live__title">
              <h2 id={liveTitleId}>{heading}</h2>
              {step > 0 && (
                <span
                  className="et-live__dots"
                  role="progressbar"
                  aria-label={tr("Passaggi del movimento")}
                  aria-valuemin={1}
                  aria-valuemax={steps.length}
                  aria-valuenow={step + 1}
                  aria-valuetext={stepCount}
                >
                  {steps.map((label, index) => (
                    <span
                      key={label}
                      data-state={index < step ? "done" : index === step ? "current" : undefined}
                    />
                  ))}
                </span>
              )}
            </div>
          </div>
          <IconButton
            className="et-live__bar-button"
            ariaLabel={tr("Chiudi")}
            disabled={busy}
            onClick={onClose}
          >
            <X size={19} strokeWidth={2.4} />
          </IconButton>
        </header>

        {step > 0 && trail}

        <form
          id="entry-wizard"
          onSubmit={submit}
          noValidate
          aria-busy={busy}
          className="ios-compose et-wizard et-live__body"
          data-step={view === "form" ? step : undefined}
        >
          {stepBody}
        </form>

        <div className="et-live__action">
          {saving ? (
            <button type="submit" form="entry-wizard" className="et-live__save" disabled={!canSave}>
              <Check size={21} strokeWidth={2.8} aria-hidden="true" />
              <span>{saveLabel}</span>
            </button>
          ) : view !== "form" ? (
            // A list opened from the last step (currency, category…): a clear
            // way back to the amount, in the thumb zone.
            <button
              type="button"
              className="et-live__back"
              disabled={busy}
              onClick={() => setView("form")}
            >
              <ChevronLeft size={20} strokeWidth={2.6} aria-hidden="true" />
              <span>{tr("Indietro")}</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
