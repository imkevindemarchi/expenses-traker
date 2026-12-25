import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight, FolderPlus, Plus, Shapes, Trash2 } from "lucide-react";
import Header from "../components/Header.component";
import FloatingButton from "../components/FloatingButton.component";
import EmptyState from "../components/EmptyState.component";
import Initial from "../components/Initial.component";
import { CategoriesSkeleton } from "../components/Skeletons.component";
import useLayoutMemory from "../hooks/useLayoutMemory.hook";
import { tr } from "../i18n";
import type { Category, Subcategory } from "../types";
import "../styles/v2/Analytics.styles.css";
import "../styles/v2/Expenses.styles.css";
import "../styles/EntryWizard.styles.css";
import "../styles/Categories.styles.css";

/**
 * Categories and their subcategories, as the category cards of the new
 * movement: the initial in the category colour, name, count and "Edit", closed
 * until the header is tapped; inside, the first row adds a subcategory, then
 * its subcategories with their initial.
 */
export default function ManagementPage({
  categories,
  subcategoriesByCategory,
  loading,
  onCreateCategory,
  onCreate,
  onEditCategory,
  onCreateSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
}: {
  categories: Category[];
  subcategoriesByCategory: Map<string, Subcategory[]>;
  loading: boolean;
  onCreateCategory: () => void;
  /** A new subcategory, its main category chosen in the sheet. */
  onCreate: () => void;
  onEditCategory: (category: Category) => void;
  onCreateSubcategory: (category: Category) => void;
  onEditSubcategory: (subcategory: Subcategory, category: Category) => void;
  onDeleteSubcategory: (subcategory: Subcategory) => void;
}) {
  useTranslation();
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  useLayoutMemory("categories", !loading, { cards: categories.length });
  const toggle = (id: string): void =>
    setOpenIds((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return (
    <main className="categories-library-page fs-page">
      <div className="analytics-content mx-auto flex w-full flex-col">
        <Header title={tr("Categorie")} />
        <p className="fs-meta et-categories__note">
          {tr(
            "Ogni sottocategoria appartiene a una categoria principale. Tutto quello che crei è visibile solo nel tuo account.",
          )}
        </p>

        {loading ? (
          <CategoriesSkeleton />
        ) : !categories.length ? (
          <EmptyState
            icon={<Shapes />}
            title={tr("Un nuovo inizio.")}
            text={tr("Crea la tua prima categoria per iniziare.")}
          />
        ) : (
          <div className="et-categories">
            {categories.map((category) => {
              const items = subcategoriesByCategory.get(category._id) ?? [];
              const open = openIds.has(category._id);
              const panelId = `category-panel-${category._id}`;
              const titleId = `category-title-${category._id}`;
              const color = {
                "--cell-color": category.color,
                "--category-color": category.color,
              } as CSSProperties;
              return (
                <section
                  key={category._id}
                  className="et-category-card"
                  style={color}
                  data-open={open || undefined}
                  aria-label={tr("Sottocategorie di {{name}}", { name: category.name })}
                >
                  <div className="et-category-card__head">
                    {/* Covers the whole header, under "Edit". */}
                    <button
                      type="button"
                      className="et-category-card__toggle"
                      aria-labelledby={titleId}
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => toggle(category._id)}
                    />
                    <span className="et-category-card__badge" aria-hidden="true">
                      <Initial name={category.name} />
                    </span>
                    <span className="et-category-card__copy">
                      <h2 id={titleId}>{category.name}</h2>
                      <span>{tr("{{count}} sottocategorie", { count: items.length })}</span>
                    </span>
                    <button
                      type="button"
                      className="et-category-card__edit"
                      aria-label={tr("Modifica {{name}}", { name: category.name })}
                      onClick={() => onEditCategory(category)}
                    >
                      {tr("Modifica")}
                    </button>
                    <ChevronDown
                      size={20}
                      strokeWidth={2.4}
                      className="et-category-card__chevron"
                      aria-hidden="true"
                    />
                  </div>
                  <div id={panelId} className="et-category-card__panel" inert={!open}>
                    <div className="et-category-card__clip">
                      <div className="et-category-card__list" role="list">
                        <button
                          type="button"
                          className="ios-cell ios-cell--action"
                          onClick={() => onCreateSubcategory(category)}
                        >
                          <span className="ios-cell__icon">
                            <Plus aria-hidden="true" />
                          </span>
                          <span className="ios-cell__label">{tr("Nuova sottocategoria")}</span>
                          <span />
                        </button>
                        {items.map((item) => (
                          <div key={item._id} className="ios-category" role="listitem">
                            <button
                              type="button"
                              className="ios-cell ios-category__open"
                              aria-label={tr("Modifica {{name}}", { name: item.name })}
                              onClick={() => onEditSubcategory(item, category)}
                            >
                              <span className="ios-cell__icon" aria-hidden="true">
                                <Initial name={item.name} />
                              </span>
                              <span className="ios-cell__label">{item.name}</span>
                              <span className="ios-cell__value">
                                <ChevronRight
                                  size={17}
                                  strokeWidth={2.4}
                                  className="ios-cell__chevron"
                                  aria-hidden="true"
                                />
                              </span>
                            </button>
                            <button
                              type="button"
                              className="ios-category__delete"
                              aria-label={tr("Elimina {{name}}", { name: item.name })}
                              title={tr("Elimina")}
                              onClick={() => onDeleteSubcategory(item)}
                            >
                              <Trash2 size={17} strokeWidth={2.1} aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <div className="mobile-floating-actions fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 max-[359px]:gap-2">
        <FloatingButton
          alwaysVisibleOnMobile
          ariaLabel={tr("Nuova categoria")}
          title={tr("Nuova categoria")}
          icon={<FolderPlus size={26} />}
          onClick={onCreateCategory}
        />
        <FloatingButton
          alwaysVisibleOnMobile
          primary
          ariaLabel={tr("Nuova sottocategoria")}
          title={tr("Nuova sottocategoria")}
          icon={<Plus size={28} />}
          onClick={onCreate}
        />
      </div>
    </main>
  );
}
