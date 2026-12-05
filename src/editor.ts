import { fireEvent } from '@dermotduffy/custom-card-helpers';
import type { HomeAssistant, LovelaceCardConfig, LovelaceCardEditor } from '@dermotduffy/custom-card-helpers';
import { css, html, LitElement, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import type { ExtendedEntityConfig, MinimalisticAreaCardConfig } from './types';

declare global {
  interface Window {
    loadCardHelpers: () => Promise<{ createCardElement: (config: LovelaceCardConfig) => HTMLElement }>;
  }
}

// The form is loaded through a built-in card's public editor factory rather than
// assuming that Home Assistant has already registered its lazy UI components.
export async function loadEditorComponents(): Promise<void> {
  if (customElements.get('ha-form')) return;
  const helpers = await window.loadCardHelpers();
  const card = helpers.createCardElement({ type: 'button' });
  const ctor = card.constructor as typeof HTMLElement & { getConfigElement?: () => Promise<HTMLElement> };
  if (!ctor.getConfigElement) throw new Error('The Home Assistant form editor is unavailable.');
  await ctor.getConfigElement();
  if (!customElements.get('ha-form')) throw new Error('The Home Assistant form editor is unavailable.');
}

type FormData = Record<string, unknown>;
type Schema = {
  name: string;
  label?: string;
  type?: string;
  flatten?: boolean;
  schema?: Schema[];
  selector?: Record<string, unknown>;
};

const labels: Record<string, [string, string]> = {
  area: ['Area', 'Gebied'],
  title: ['Title', 'Titel'],
  image: ['Background image URL', 'URL achtergrondafbeelding'],
  icon: ['Icon', 'Icoon'],
  camera_image: ['Camera background', 'Camera als achtergrond'],
  camera_view: ['Camera mode', 'Cameramodus'],
  show_area_icon: ['Show area icon', 'Gebiedsicoon tonen'],
  hide_unavailable: ['Hide unavailable entities', 'Niet-beschikbare entiteiten verbergen'],
  shadow: ['Text and icon shadow', 'Schaduw voor tekst en iconen'],
  state_color: ['Color icons by state', 'Iconen kleuren volgens status'],
  darken_image: ['Darken background', 'Achtergrond donkerder maken'],
  force_dialog: ['Open more-info instead of toggling', 'Details openen in plaats van schakelen'],
  appearance: ['Appearance', 'Weergave'],
  align: ['Alignment', 'Uitlijning'],
  sensors: ['Sensors', 'Sensoren'],
  buttons: ['Buttons', 'Knoppen'],
  title_entities: ['Entities in title', 'Entiteiten in titel'],
  style: ['Colors and sizes', 'Kleuren en afmetingen'],
  color: ['Text / icon color', 'Tekst- / icoonkleur'],
  background_color: ['Background color', 'Achtergrondkleur'],
  shadow_color: ['Shadow color', 'Schaduwkleur'],
  sensors_color: ['Sensor color', 'Sensorkleur'],
  buttons_color: ['Button color', 'Knopkleur'],
  sensors_icon_size: ['Sensor icon size (e.g. 18px)', 'Icoongrootte sensoren (bijv. 18px)'],
  sensors_button_size: ['Sensor button size (e.g. 32px)', 'Knopgrootte sensoren (bijv. 32px)'],
  buttons_icon_size: ['Button icon size (e.g. 24px)', 'Icoongrootte knoppen (bijv. 24px)'],
  buttons_button_size: ['Button size (e.g. 48px)', 'Knopgrootte (bijv. 48px)'],
  interactions: ['Interactions', 'Acties'],
  tap_action: ['Tap', 'Tikken'],
  hold_action: ['Hold', 'Vasthouden'],
  double_tap_action: ['Double tap', 'Dubbel tikken'],
  entity: ['Entity', 'Entiteit'],
  section: ['Position', 'Positie'],
  show_state: ['Show state', 'Status tonen'],
  hide: ['Hide entity', 'Entiteit verbergen'],
  attribute: ['Attribute', 'Attribuut'],
  unit_of_measurement: ['Unit override', 'Eenheid overschrijven'],
  prefix: ['Attribute prefix', 'Voorvoegsel attribuut'],
  suffix: ['Attribute suffix', 'Achtervoegsel attribuut'],
};

const text = (name: string): Schema => ({ name, selector: { text: {} } });
const boolean = (name: string): Schema => ({ name, selector: { boolean: {} } });
const group = (name: string, schema: Schema[], flatten = false): Schema => ({
  name,
  type: 'expandable',
  flatten,
  schema,
});

// Keep template-valued booleans and selectors out of controls that would coerce
// their values. They remain in the original configuration when other fields change.
const isTemplate = (value: unknown) => typeof value === 'string' && value.trim().startsWith('${');
const editable = (schema: Schema[], data: object): Schema[] =>
  schema
    .filter((field) => !isTemplate((data as FormData)[field.name]))
    .map((field) =>
      field.schema
        ? {
            ...field,
            schema: editable(field.schema, field.flatten ? data : (((data as FormData)[field.name] || {}) as FormData)),
          }
        : field,
    );

// Only merge fields actually exposed by the form. Unknown YAML options, nested
// state rules, grid_options and visibility are never rewritten by this editor.
export function mergeFormData<T extends object>(previous: T, value: FormData, schema: Schema[]): T {
  let result = { ...previous } as FormData;
  for (const field of schema) {
    if (field.schema && field.flatten) {
      result = mergeFormData(result, value, field.schema);
    } else if (field.name in value) {
      const next = value[field.name];
      if (field.schema) {
        result[field.name] = mergeFormData(
          ((previous as FormData)[field.name] || {}) as FormData,
          (next || {}) as FormData,
          field.schema,
        );
      } else if (next === '' || next === null || next === undefined) {
        delete result[field.name];
      } else {
        result[field.name] = next;
      }
    }
  }
  return result as T;
}

function omitDefaults<T extends object>(config: T, defaults: FormData): T {
  const result = { ...config } as FormData;
  for (const [key, value] of Object.entries(defaults)) {
    if (result[key] === value) delete result[key];
  }
  return result as T;
}

function compactConfig(config: MinimalisticAreaCardConfig): MinimalisticAreaCardConfig {
  const result = omitDefaults(config, {
    compact: true,
    state_color: true,
    hide_unavailable: false,
    show_area_icon: false,
    shadow: false,
    darken_image: false,
    force_dialog: false,
    camera_view: 'auto',
  });
  if (result.align) {
    result.align = omitDefaults(result.align, {
      title: 'left',
      sensors: 'left',
      buttons: 'right',
      title_entities: 'right',
    });
    if (!Object.keys(result.align).length) delete result.align;
  }
  if (result.style && !Object.keys(result.style).length) delete result.style;
  return result;
}

@customElement('better-minimalistic-area-card-editor')
export class BetterMinimalisticAreaCardEditor extends LitElement implements LovelaceCardEditor {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private config?: MinimalisticAreaCardConfig;
  private manualEntities: Array<string | ExtendedEntityConfig> = [];

  public setConfig(config: LovelaceCardConfig): void {
    this.config = config as MinimalisticAreaCardConfig;
    if (config.entities !== undefined) this.manualEntities = [...config.entities];
  }

  private t(en: string, nl: string): string {
    return this.hass?.locale?.language?.startsWith('nl') ? nl : en;
  }

  private computeLabel = (schema: Schema): string => {
    const pair = labels[schema.name];
    return schema.label || (pair ? this.t(...pair) : schema.name);
  };

  private select(name: string, options: Array<[string, string, string]>): Schema {
    return {
      name,
      selector: {
        select: { mode: 'dropdown', options: options.map(([value, en, nl]) => ({ value, label: this.t(en, nl) })) },
      },
    };
  }

  private actions(defaultTap = 'none'): Schema {
    return group(
      'interactions',
      ['tap_action', 'hold_action', 'double_tap_action'].map((name) => ({
        name,
        selector: {
          ui_action: {
            default_action: name === 'tap_action' ? defaultTap : name === 'hold_action' ? 'more-info' : 'none',
            actions: ['none', 'more-info', 'toggle', 'navigate', 'url', 'perform-action'],
          },
        },
      })),
      true,
    );
  }

  private cardSchema(): Schema[] {
    return editable(
      [
        { name: 'area', selector: { area: {} } },
        {
          ...text('title'),
          label: this.t('Custom title (leave empty for area name)', 'Eigen titel (leeg = gebiedsnaam)'),
        },
        group(
          'appearance',
          [
            { name: 'icon', selector: { icon: {} } },
            boolean('show_area_icon'),
            text('image'),
            { name: 'camera_image', selector: { entity: { domain: 'camera' } } },
            this.select('camera_view', [
              ['auto', 'Automatic', 'Automatisch'],
              ['live', 'Live', 'Live'],
            ]),
            ...['hide_unavailable', 'state_color', 'darken_image', 'shadow', 'force_dialog'].map(boolean),
          ],
          true,
        ),
        group(
          'align',
          ['title', 'sensors', 'buttons', 'title_entities'].map((name) =>
            this.select(name, [
              ['left', 'Left', 'Links'],
              ['center', 'Center', 'Midden'],
              ['right', 'Right', 'Rechts'],
            ]),
          ),
        ),
        group(
          'style',
          [
            'color',
            'background_color',
            'shadow_color',
            'sensors_color',
            'buttons_color',
            'sensors_icon_size',
            'sensors_button_size',
            'buttons_icon_size',
            'buttons_button_size',
          ].map(text),
        ),
        this.actions(),
      ],
      this.config || {},
    );
  }

  private entitySchema(entity: ExtendedEntityConfig): Schema[] {
    const toggles = ['fan', 'input_boolean', 'light', 'switch', 'group', 'automation', 'humidifier'];
    const dialog = entity.force_dialog ?? this.config?.force_dialog;
    const defaultTap = dialog || !toggles.includes(entity.entity.split('.')[0]) ? 'more-info' : 'toggle';
    return editable(
      [
        { name: 'entity', selector: { entity: {} } },
        this.select('section', [
          ['auto', 'Automatic', 'Automatisch'],
          ['sensors', 'Sensors', 'Sensoren'],
          ['buttons', 'Buttons', 'Knoppen'],
          ['title', 'Title', 'Titel'],
        ]),
        text('title'),
        { name: 'icon', selector: { icon: {} } },
        ...['show_state', 'state_color', 'hide_unavailable', 'force_dialog', 'hide'].map(boolean),
        ...['attribute', 'unit_of_measurement', 'prefix', 'suffix', 'color'].map(text),
        this.actions(defaultTap),
      ],
      entity,
    );
  }

  private form(data: object, schema: Schema[], change: (ev: CustomEvent<{ value: FormData }>) => void): TemplateResult {
    return html`<ha-form
      .hass=${this.hass}
      .data=${data}
      .schema=${schema}
      .computeLabel=${this.computeLabel}
      @value-changed=${change}
    ></ha-form>`;
  }

  private emit(config: MinimalisticAreaCardConfig): void {
    this.config = compactConfig(config);
    fireEvent(this, 'config-changed', { config: this.config });
  }

  private toggleAutomatic(ev: Event): void {
    if (!this.config) return;
    const config = { ...this.config };
    if ((ev.target as HTMLInputElement).checked) {
      this.manualEntities = [...(config.entities || [])];
      delete config.entities;
    } else {
      config.entities = [...this.manualEntities];
    }
    this.emit(config);
  }

  private updateEntities(entities: Array<string | ExtendedEntityConfig>): void {
    if (!this.config) return;
    this.manualEntities = entities;
    this.emit({ ...this.config, entities });
  }

  private moveEntity(index: number, offset: number): void {
    const entities = [...(this.config?.entities || [])];
    [entities[index], entities[index + offset]] = [entities[index + offset], entities[index]];
    this.updateEntities(entities);
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this.config || !this.hass) return nothing;
    const schema = this.cardSchema();
    return html`
      ${this.form({ state_color: true, ...this.config }, schema, (ev) => {
        ev.stopPropagation();
        const config = mergeFormData(this.config!, ev.detail.value, schema);
        this.emit(config);
      })}
      <fieldset>
        <legend>${this.t('Entities', 'Entiteiten')}</legend>
        <label class="automatic"
          ><input
            type="checkbox"
            .checked=${this.config.entities === undefined}
            @change=${this.toggleAutomatic}
          />${this.t(
            'Use entities from the area automatically',
            'Entiteiten uit het gebied automatisch gebruiken',
          )}</label
        >
        ${this.config.entities === undefined
          ? html`<p>
              ${this.t(
                'Select an area above. Its sensors and controls will appear automatically.',
                'Selecteer hierboven een gebied. De sensoren en knoppen verschijnen automatisch.',
              )}
            </p>`
          : html`
              ${repeat(
                this.config.entities,
                (_, index) => index,
                (entry, index) => {
                  const entity = typeof entry === 'string' ? { entity: entry } : entry;
                  const entitySchema = this.entitySchema(entity);
                  return html`<details>
                    <summary>${entity.entity || this.t('Entity', 'Entiteit')}</summary>
                    <div class="entity-controls">
                      <button type="button" .disabled=${index === 0} @click=${() => this.moveEntity(index, -1)}>
                        ${this.t('Move up', 'Omhoog')}
                      </button>
                      <button
                        type="button"
                        .disabled=${index === this.config!.entities!.length - 1}
                        @click=${() => this.moveEntity(index, 1)}
                      >
                        ${this.t('Move down', 'Omlaag')}
                      </button>
                      <button
                        type="button"
                        @click=${() => this.updateEntities(this.config!.entities!.filter((_, i) => i !== index))}
                      >
                        ${this.t('Remove', 'Verwijderen')}
                      </button>
                    </div>
                    ${this.form(
                      {
                        show_state: !entity.entity.startsWith('binary_sensor.'),
                        state_color: this.config?.state_color ?? true,
                        ...entity,
                      },
                      entitySchema,
                      (ev) => {
                        ev.stopPropagation();
                        const entities = [...this.config!.entities!];
                        const updated = mergeFormData(entity, ev.detail.value, entitySchema) as ExtendedEntityConfig;
                        entities[index] = updated;
                        this.updateEntities(entities);
                      },
                    )}
                  </details>`;
                },
              )}
              ${this.form(
                {},
                [{ name: 'entity', label: this.t('Add entity', 'Entiteit toevoegen'), selector: { entity: {} } }],
                (ev) => {
                  ev.stopPropagation();
                  if (typeof ev.detail.value.entity === 'string' && ev.detail.value.entity) {
                    this.updateEntities([...(this.config!.entities || []), ev.detail.value.entity]);
                  }
                },
              )}
            `}
      </fieldset>
      <p>
        ${this.t(
          'Templates and advanced state rules can be edited in the code editor. They are preserved when you use this form.',
          'Templates en geavanceerde statusregels kun je in de code-editor aanpassen. Ze blijven bewaard wanneer je dit formulier gebruikt.',
        )}
      </p>
    `;
  }

  static styles = css`
    :host {
      display: block;
      color: var(--primary-text-color);
    }
    p {
      color: var(--secondary-text-color);
      line-height: 1.5;
    }
    fieldset {
      border: 1px solid var(--divider-color);
      border-radius: var(--ha-border-radius-md, 8px);
      margin: 16px 0;
      padding: 16px;
      min-width: 0;
    }
    legend {
      padding-inline: 8px;
    }
    .automatic {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 48px;
      cursor: pointer;
    }
    input {
      accent-color: var(--primary-color);
      width: 20px;
      height: 20px;
    }
    details {
      border-top: 1px solid var(--divider-color);
      margin-block: 12px;
      padding-block: 8px;
    }
    summary {
      cursor: pointer;
      min-height: 40px;
      align-content: center;
      overflow-wrap: anywhere;
    }
    .entity-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-block: 8px;
    }
    button {
      font: inherit;
      color: var(--primary-color);
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      padding: 8px 12px;
      min-height: 40px;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    button:focus-visible,
    summary:focus-visible,
    input:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
  `;
}
