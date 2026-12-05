# Better Minimalistic Area Card

[![GitHub Release][releases-shield]][releases]
[![License][license-shield]](LICENSE.md)
[![hacs_badge](https://img.shields.io/badge/HACS-Default-orange.svg?style=for-the-badge)](https://github.com/custom-components/hacs)

A minimalistic area card to have a control panel of your house on your dashboard. This card will show numeric sensors with its value, and binary sensors with only the icon. Switches and lights will have their own button that you can tap/click to toggle, or tap/click and hold to see detailed information.

![Sample preview](docs/sample.png)

## Installation

### HACS

Better Minimalistic Area Card is available in [HACS][hacs] (Home Assistant Community Store).

Use this link to directly go to the repository in HACS

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=LesTR&repository=homeassistant-minimalistic-area-card)

_or_

1. Install HACS if you don't have it already
2. Open HACS in Home Assistant
3. Search for "Better Minimalistic Area Card"
4. Click the download button. ⬇️

### Manual

1. Download `better-minimalistic-area-card.js` file from the [latest release][release-url].
2. Put `better-minimalistic-area-card.js` file into your `config/www` folder.
3. Add reference to `better-minimalistic-area-card.js` in Dashboard. There's two way to do that:
   - **Using UI:** _Settings_ → _Dashboards_ → _More Options icon_ → _Resources_ → _Add Resource_ → Set _Url_ as `/local/better-minimalistic-area-card.js` → Set _Resource type_ as `JavaScript Module`.
     **Note:** If you do not see the Resources menu, you will need to enable _Advanced Mode_ in your _User Profile_
   - **Using YAML:** Add following code to `lovelace` section.

     ```yaml
     resources:
       - url: /local/better-minimalistic-area-card.js
         type: module
     ```

This is a fork of [junalmeida/homeassistant-minimalistic-area-card](https://github.com/junalmeida/homeassistant-minimalistic-area-card), and I would like to thank the original author. The reason for renaming can be found in [issue 128](https://github.com/LesTR/homeassistant-minimalistic-area-card/issues/128).

## Migration from the original card

- replace type from `custom:minimalistic-area-card` by `custom:better-minimalistic-area-card`.

## Development environment

The bundled Compose environment runs a Node.js 24 development container and a
separate Home Assistant 2026.12.0 instance. It uses demo entities and its own
persistent configuration. Ports are bound to your local machine only.

Start your Docker runtime first. On macOS you can use Docker Desktop or Colima
(`colima start`). From a local terminal in this repository, run:

```sh
npm run dev:up
```

Open <http://localhost:9123> and create a local test account on first use. Skip
adding real devices. The **Card examples** sidebar entry contains Sections and
Masonry examples, compact and roomy cards, and controls for the example sensors.

To test the visual editor, create a new dashboard under **Settings → Dashboards**,
add a Sections view, and select **Better minimalistic area card** in the card
picker. The bundled examples are a separate YAML dashboard; use the new dashboard
for editing cards, changing their size, and testing saved configurations. For
automatic area discovery, create a test area and assign some demo entities to it.

Source changes rebuild the development bundle automatically, including source
maps. Home Assistant serves a development loader from the shared build volume at
`/local/area-card/dev-loader.js?v=1`. On every page reload, it fetches a fresh
manifest and loads the current bundle using a content-hashed filename. Reload
the page after a build; regular reloads pick up the latest version automatically.
The development server is also available at <http://localhost:6001>.

For VS Code, install the **Dev Containers** extension and choose **Dev Containers:
Reopen in Container**. It starts the same services. Dependencies and generated
bundles use Docker volumes, keeping container dependencies separate from any
macOS dependencies. The Edge launch configuration points at the local examples.

Useful commands, run from a local terminal:

| Command               | Purpose                                                                                        |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run dev:restart` | Restart the services after changing the HA configuration or build configuration                |
| `npm run dev:status`  | Show container status                                                                          |
| `npm run dev:logs`    | Follow the logs; stop following with Ctrl+C                                                    |
| `npm run dev:check`   | Run formatting, lint, type checks, tests and HA configuration validation inside the containers |
| `npm run dev:build`   | Verify and build a minified production bundle in the container, then copy it to local `dist/`  |
| `npm run dev:down`    | Stop and remove the containers while preserving test accounts and dashboards                   |

After testing, `npm run dev:build` produces
`dist/better-minimalistic-area-card.js` for manual installation or a release. This
command does not deploy to another Home Assistant instance. The container's build
volume is separate from the local `dist/` directory; use this command to export it.

Without Docker, Node.js 24 or newer can run `yarn install --frozen-lockfile`,
`npm start`, `npm run check` and `npm run build`. The development server then runs
on port 6001, and a separate Home Assistant installation is needed for UI testing.

## Options

### Visual editor and Sections dashboards

Add **Better minimalistic area card** from the dashboard card picker. In the visual
editor you can select an area, set the title and background, change appearance and
alignment, and configure tap, hold and double-tap actions.

Entities from the selected area are shown automatically. Turn off automatic entity
selection to add, remove and reorder entities with the picker. Expand an entity to
set its position (sensors, buttons or title), icon, state display and actions.

A new card saves only the selected area. Its title, background image and entities
follow that area automatically, so changing the area does not leave the previous
area's title or entity list behind. Set a custom title to override the area name;
clear the title field to use the area name again. Default appearance values are
omitted when saving changes in the visual editor. A minimal configuration is:

```yaml
type: custom:better-minimalistic-area-card
area: living_room
```

On a **Sections** dashboard, use Home Assistant's **Layout** tab to change the card's
width and height. The card defaults to 6 of 12 columns and a height that follows
its content. Use the native **Fit height to content** option to switch between
automatic and fixed height. The card editor does not duplicate this setting.
Sensor and button rows wrap at narrower widths; content scrolls inside the card
if a fixed height is too small.
Home Assistant stores your size in `grid_options`. Masonry dashboards continue to
use `getCardSize()`.

Existing YAML configurations remain supported. Templates and advanced `state`
rules can still be edited in Home Assistant's code editor and are preserved when
changing other fields in the visual editor. Template-valued fields are omitted
from controls that would otherwise replace them with a fixed value.

For entity options, see <https://www.home-assistant.io/dashboards/entities/#options-for-entities>.

For `tap_action` options, see <https://www.home-assistant.io/dashboards/actions/>.

```yaml
- type: custom:better-minimalistic-area-card
  title: Living Room
  image: /local/img/living-room.jpg #any image file on /config/www or an absolute image url. optional, it uses area image if area is specified. (optional)
  area: living_room # area id of an existing area defined in HA. (optional)
  camera_image: camera.living_room # a camera entity to use as background (optional)
  camera_view: 'auto' # auto, live (optional)
  icon: mdi:sofa #(optional) Override the area icon.
  show_area_icon: true # boolean (optional), default false. Show the are icon in the title. The top-level option icon can override the icon defined in the area.
  shadow: true # Draws a drop shadow on icons (optional)
  hide_unavailable: false # Hide unavailable entities (optional, default false)
  state_color: true # enable or disable HA colors for all entities
  shadow: true # enable a drop shadow on entity icons to contrast with the background
  darken_image: true # reduce brightness of the background image to constrast with entities
  force_dialog: false # the default value for force_dialog on entities (optinal). Default: false
  style:
    color: red # Override the color for text and icons (optional)
    sensors_color: blue #Override the color for sensors (optional)
    sensors_icon_size: 18px #Override size for the icons in sensors area (optional, default 18px)
    sensors_button_size: 32px #Override the clickable area on icons in sensors area (optional, default 32px)
    buttons_color: blue #Override the color for buttons (optional)
    buttons_icon_size: 24px #Override size for the icons in buttons area (optional, default 24px)
    buttons_button_size: 48px #Override the clickable area on icons in buttons area (optional, default 48px)
    background_color: yellow # a color name, rgb hex or rgba function when an image is not provided (optional)
    shadow_color: grey # a color name, rgb hex or rgba function for shadow when enabled
  align:
    title: left # text align, values: left, right, center (optional)
    sensors: left # text align, values: left, right, center (optional)
    buttons: right # text align, values: left, right, center (optional)
    title_entities: right # text align, values: left, right (optional)
  tap_action:
    action: navigate
    navigation_path: /lovelace/living-room
  entities: #optional, lists area entities automatically if ommited.
    - entity: media_player.living_room_tv
      state_color: false # enable or disable HA colors for this entity
      hide: false # show/hide entity (optional), default false
      force_dialog: false # force dialog for buttons instead of calling toogle
      show_state: true #show/hide state for sensors (binary_sensors are hidden by default) (optional, default true)
      section: auto # define the section where to show given entity (optional), default 'auto', possible values: auto, sensors, buttons, title. Sensors means the first line, buttons the second one, title op.
      unit_of_measurement: "my unit" # overrides the units of entity. (optional, default empty). Useful when entity don't have attribute with units.
      hide_unavailable: false #Hide unavailable entities (optional, default false)
      title: "Overrided title for this entity" # overrides entity title. (optional)
    - entity: switch.fireplace_on_off
    - entity: cover.window_covering
      tap_action:
        action: toggle
    - entity: media_player.speaker
    - entity: light.living_room_lamp
    - entity: sensor.hallway_humidity
    - entity: sensor.hallway_temperature
      color: blue
    - entity: binary_sensor.main_door_opening
      icon: mdi:door
      state_color: true
      state:
        - value: 'on'
          color: green
          icon: mdi:door-open
        - value: 'off'
          color: red
          icon: mdi:door-closed
```

## State based overrides

Example:

```yaml
state: # array of values
  - value: value # state value to match
    operator: '==' # optinal(default ==) - See state operators for details
    icon: mdi:my-icon" # entity icon used when state match
    color: color # color used when state match
    hide: false # Default false, conditionally hide the entity when state match given value
    hide_unavailable: false #Hide unavailable entities (optional, default false)
```

### State operators

The order of your elements in the `state` object matters. The first one which is `true` will match. This copied the functionality from [button-card](https://github.com/custom-cards/button-card).

|  Operator  | `value` example | Description                                                                                                                                                                           |
| :--------: | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|    `<`     | `5`             | Current state is inferior to `value`                                                                                                                                                  |
|    `<=`    | `4`             | Current state is inferior or equal to `value`                                                                                                                                         |
|    `==`    | `42` or `'on'`  | **This is the default if no operator is specified.** Current state is equal (`==` javascript) to `value`                                                                              |
|    `>=`    | `32`            | Current state is superior or equal to `value`                                                                                                                                         |
|    `>`     | `12`            | Current state is superior to `value`                                                                                                                                                  |
|    `!=`    | `'normal'`      | Current state is not equal (`!=` javascript) to `value`                                                                                                                               |
|  `regex`   | `'^norm.*$'`    | `value` regex applied to current state does match                                                                                                                                     |
| `template` |                 | See [templates](#experimental-templating-support) for examples. `value` needs to be a javascript expression which returns a boolean. If the boolean is true, it will match this state |
| `default`  | N/A             | If nothing matches, this is used                                                                                                                                                      |

## Experimental Templating support

You can use experimental support for templating that allows you to create a dynamic value based on the state or other attribute of any entity.
Everything inside `${}` is now evaluated as a template.

Example:

```yaml
entities:
  - entity: climate.bedroom_thermostat_thermostat
    hide: ${hass.states['input_boolean.heating_season'].state === 'off'}
  - entity: binary_sensor.washing_machine_water_leakage_sensor_moisture
    hide: ${state == "off"}
```

### Variables and types exposes in templates

```
hass : HomeAssistant - homeassistant object
state : any - state value of given entity or null
user : CurrentUser - structure represents the currently logged user
helpers: object - functions exposed to be used in the templates - see bellow
```

### Helpers

Templates supports a cople of function which can be used in templates. For concreate examples, please see `test/utils.test.ts`.

| Helper                | Example                                                     | Description                                                                                                                                                                                                                                                                                                        |
| --------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| helpers.states        | `${helpers.states('binary_sensor.night')}`                  | Returns the state string (not the state object) of the given entity, `unknown` if it doesn’t exist, and `unavailable` if the object exists but is not available.                                                                                                                                                   |
| helpers.state_attr    | `${helpers.state_attr('switch.light','another_attribute')}` | will return the value of the attribute or `null` if it doesn’t exist.                                                                                                                                                                                                                                              |
| helpers.is_state      | `${helpers.is_state('switch.light','off')}"`                | compares an entity’s state with a specified state or list of states and returns True or False. is_state('device_tracker.paulus', 'home') will test if the given entity is the specified state. is_state('device_tracker.paulus', ['home', 'work']) will test if the given entity is any of the states in the list. |
| helpers.is_state_attr | `${helpers.is_state_attr('some_attribute',['10','20'])}"`   | will test if the given entity attribute is the specified state or in the list of given values                                                                                                                                                                                                                      |
| helpers.has_value     | `${helpers.has_value('switch.light')}"`                     | will test if the given entity is not unknown or unavailable.                                                                                                                                                                                                                                                       |

### CSS variables

- `--ha-better-minimalistic-area-card-color` - configure color for text, sensors, buttons and state values
- `--ha-better-minimalistic-area-card-sensors-color` - configure color for sensors and state values in the sensors area
- `--ha-better-minimalistic-area-card-sensors-icon-size` - configure size for the icons in the sensors area (default 18px)
- `--ha-better-minimalistic-area-card-sensors-button-size` - configure clickable size on icons in the sensors area (default 32px)
- `--ha-better-minimalistic-area-card-buttons-icon-size` - configure size for the icons in the buttons area (default 24px)
- `--ha-better-minimalistic-area-card-buttons-button-size` - configure clickable size on icons in the buttons area (default 48px)
- `--ha-better-minimalistic-area-card-buttons-color` - configure color for buttons and state values in the buttons area
- `--ha-better-minimalistic-area-card-shadow-color` - configure color of shadow (when enabled)

<!-- Badges -->

[license-shield]: https://img.shields.io/github/license/lestr/homeassistant-minimalistic-area-card.svg?style=for-the-badge
[releases-shield]: https://img.shields.io/github/release/lestr/homeassistant-minimalistic-area-card.svg?style=for-the-badge
[releases]: https://github.com/lestr/homeassistant-minimalistic-area-card/releases

<!-- References -->

[hacs]: https://hacs.xyz
[release-url]: https://github.com/LesTR/homeassistant-minimalistic-area-card/releases
