import { type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, FolderPlus, Plus, Shapes, Trash2 } from "lucide-react";
import Header from "../components/Header.component";
import FloatingButton from "../components/FloatingButton.component";
import EmptyState from "../components/EmptyState.component";
import Initial from "../components/Initial.component";
import { CategoriesSkeleton } from "../components/Skeletons.component";
import { tr } from "../i18n";
import type { Category, Subcategory } from "../types";
import "../styles/v2/Analytics.styles.css";
import "../styles/v2/Expenses.styles.css";
import "../styles/EntryWizard.styles.css";
import "../styles/Categories.styles.css";

/**
 * Categories and their subcategories, with the look of the new movement: one
 * card per category (its colour as a faint wash, the solid icon, name, count
 * and "Edit"), then its subcategories as grouped rows with their initial; the
 * last row adds one.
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
  return (
    <main className="categories-library-page w-full pb-8 md:py-10">
      <div className="analytics-content mx-auto flex w-full flex-col">
        <Header title={tr("Categorie")} />
        <p className="ios-analytics__footnote !-mt-5">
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
              const color = {
                "--cell-color": category.color,
                "--category-color": category.color,
              } as CSSProperties;
              return (
                <section
                  key={category._id}
                  className="et-category-card"
                  style={color}
                  aria-label={tr("Sottocategorie di {{name}}", { name: category.name })}
                >
                  <div className="et-category-card__head">
                    <span className="et-category-card__badge" aria-hidden="true">
                      <Shapes />
                    </span>
                    <span className="et-category-card__copy">
                      <h2>{category.name}</h2>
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
                  </div>
                  <div className="et-category-card__list" role="list">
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
          ariaLabel={tr("Nuova sottocategoria")}
          title={tr("Nuova sottocategoria")}
          icon={<Plus size={28} />}
          onClick={onCreate}
        />
      </div>
    </main>
  );
}
