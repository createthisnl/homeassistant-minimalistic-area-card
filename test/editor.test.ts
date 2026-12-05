import { BetterMinimalisticAreaCardEditor, loadEditorComponents } from '../src/editor';
import type { HomeAssistant } from '@dermotduffy/custom-card-helpers';
import type { ExtendedEntityConfig, MinimalisticAreaCardConfig } from '../src/types';

type Form = HTMLElement & {
  data: Record<string, unknown>;
  schema: Array<{ name: string; schema?: Form['schema'] }>;
  computeLabel: (schema: { name: string }) => string;
};

let editor: BetterMinimalisticAreaCardEditor;
let changes: CustomEvent<{ config: MinimalisticAreaCardConfig }>[];
const config: MinimalisticAreaCardConfig = {
  type: 'custom:better-minimalistic-area-card',
  area: 'kitchen',
  title: 'Kitchen',
  grid_options: { columns: 9, rows: 4 },
  visibility: [{ condition: 'user', users: ['user-id'] }],
  style: { color: 'red', sensors_icon_size: '20px' },
  entities: [
    {
      entity: 'light.kitchen',
      state: [{ value: 'on', color: 'green' }],
      hide: '${state === "off"}',
    } as unknown as ExtendedEntityConfig,
  ],
};

beforeAll(async () => {
  // Exercise cold loading through the supported card helper before registering
  // the form test double. Tests below verify our integration boundary, not HA's form implementation.
  class BuiltInCard extends HTMLElement {
    static async getConfigElement() {
      customElements.define('ha-form', class extends HTMLElement {});
      return document.createElement('div');
    }
  }
  customElements.define('test-built-in-card', BuiltInCard);
  window.loadCardHelpers = jest.fn(async () => ({ createCardElement: () => new BuiltInCard() }));
  await loadEditorComponents();
  expect(window.loadCardHelpers).toHaveBeenCalledTimes(1);
  await loadEditorComponents();
  expect(window.loadCardHelpers).toHaveBeenCalledTimes(1);
});

beforeEach(async () => {
  editor = new BetterMinimalisticAreaCardEditor();
  editor.hass = { locale: { language: 'nl' } } as HomeAssistant;
  changes = [];
  editor.addEventListener('config-changed', (ev) => changes.push(ev as CustomEvent));
  editor.setConfig(config);
  document.body.appendChild(editor);
  await editor.updateComplete;
});

afterEach(() => editor.remove());

function changeForm(form: Form, value: Record<string, unknown>) {
  form.dispatchEvent(new CustomEvent('value-changed', { detail: { value }, bubbles: true, composed: true }));
  return changes[changes.length - 1].detail.config;
}

const forms = () => [...editor.shadowRoot!.querySelectorAll<Form>('ha-form')];

function schemaNames(schema: Form['schema']): string[] {
  return schema.flatMap((field) => [field.name, ...schemaNames(field.schema || [])]);
}

test('renders a localized visual editor without an embedded YAML editor', () => {
  expect(changes).toHaveLength(0);
  expect(editor.shadowRoot!.querySelector('ha-yaml-editor')).toBeNull();
  expect(forms()[0].computeLabel({ name: 'area' })).toBe('Gebied');
  expect(schemaNames(forms()[0].schema)).not.toContain('compact');
  expect(schemaNames(forms()[0].schema)).toEqual(expect.arrayContaining(['area', 'title', 'style', 'tap_action']));
});

test('preserves layout, visibility and advanced entity rules while changing a card field', () => {
  const changed = changeForm(forms()[0], { title: 'Dining room', visibility: [] });
  expect(changed.title).toBe('Dining room');
  expect(changed.grid_options).toBe(config.grid_options);
  expect(changed.visibility).toBe(config.visibility);
  expect(changed.entities).toBe(config.entities);
  expect(config.title).toBe('Kitchen');
  expect(changes[changes.length - 1].bubbles).toBe(true);
  expect(changes[changes.length - 1].composed).toBe(true);
});

test('clears an optional nested field, preserves its siblings and keeps false values', () => {
  const changed = changeForm(forms()[0], { style: { color: '' }, state_color: false });
  expect(changed.style).toEqual({ sensors_icon_size: '20px' });
  expect(changed.state_color).toBe(false);
  expect(config.style!.color).toBe('red');
});

test('changing the area keeps automatic title and entities implicit and does not serialize form defaults', async () => {
  editor.setConfig({ type: config.type, area: 'kitchen' });
  await editor.updateComplete;
  const form = forms()[0];
  const changed = changeForm(form, { ...form.data, area: 'office' });
  expect(changed).toEqual({ type: config.type, area: 'office' });
  await editor.updateComplete;
  expect(editor.shadowRoot!.querySelector('input')!.checked).toBe(true);
  expect(forms()).toHaveLength(1);
});

test('changing the area preserves an explicit custom title and manual entities', () => {
  const changed = changeForm(forms()[0], { ...forms()[0].data, area: 'office' });
  expect(changed.title).toBe('Kitchen');
  expect(changed.entities).toBe(config.entities);
});

test('clearing a custom title restores the implicit area title', () => {
  const changed = changeForm(forms()[0], { ...forms()[0].data, title: '' });
  expect(changed).not.toHaveProperty('title');
  expect(changed.area).toBe('kitchen');
});

test('omits default appearance and alignment settings without losing custom colors', () => {
  const changed = changeForm(forms()[0], {
    compact: true,
    state_color: true,
    shadow: false,
    align: { title: 'left', sensors: 'left', buttons: 'right', title_entities: 'right' },
    style: { background_color: 'blue' },
  });
  expect(changed).not.toHaveProperty('compact');
  expect(changed).not.toHaveProperty('state_color');
  expect(changed).not.toHaveProperty('shadow');
  expect(changed).not.toHaveProperty('align');
  expect(changed.style).toEqual({ ...config.style, background_color: 'blue' });
});

test.each(['auto', 4] as const)('leaves native Layout height %s intact when editing card content', async (rows) => {
  const grid_options = { columns: 9, rows };
  editor.setConfig({ ...config, grid_options });
  await editor.updateComplete;
  const changed = changeForm(forms()[0], { ...forms()[0].data, title: 'Updated title' });
  expect(changed.grid_options).toBe(grid_options);
  expect(changed).not.toHaveProperty('compact');
});

test('edits an entity without replacing advanced rules or template values', () => {
  const form = forms()[1];
  expect(schemaNames(form.schema)).not.toContain('hide');
  const changed = changeForm(form, { entity: 'light.other', title: 'Other lamp', hide: false });
  const entity = changed.entities![0] as ExtendedEntityConfig;
  expect(entity.entity).toBe('light.other');
  expect(entity.title).toBe('Other lamp');
  expect(entity.state).toBe((config.entities![0] as ExtendedEntityConfig).state);
  expect(entity.hide).toBe('${state === "off"}');
  expect((config.entities![0] as ExtendedEntityConfig).entity).toBe('light.kitchen');
});

test('adds an entity with the picker', () => {
  const changed = changeForm(forms()[forms().length - 1], { entity: 'sensor.temperature' });
  expect(changed.entities).toEqual([...config.entities!, 'sensor.temperature']);
});

test('removes an entity without switching an empty list to automatic discovery', () => {
  const remove = [...editor.shadowRoot!.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === 'Verwijderen',
  )!;
  remove.click();
  expect(changes[changes.length - 1].detail.config.entities).toEqual([]);
});

test('switches between automatic discovery and the previous manual entity configuration', async () => {
  const checkbox = editor.shadowRoot!.querySelector('input')!;
  checkbox.checked = true;
  checkbox.dispatchEvent(new Event('change'));
  expect(changes[changes.length - 1].detail.config).not.toHaveProperty('entities');
  await editor.updateComplete;
  expect(forms()).toHaveLength(1);
  checkbox.checked = false;
  checkbox.dispatchEvent(new Event('change'));
  expect(changes[changes.length - 1].detail.config.entities).toEqual(config.entities);
});

test('reorders entities without dropping their options', async () => {
  editor.setConfig({ ...config, entities: [...config.entities!, 'sensor.temperature'] });
  await editor.updateComplete;
  const down = [...editor.shadowRoot!.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === 'Omlaag',
  )!;
  down.click();
  expect(changes[changes.length - 1].detail.config.entities).toEqual(['sensor.temperature', ...config.entities!]);
});
