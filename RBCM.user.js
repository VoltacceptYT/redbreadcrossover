// ==UserScript==
// @name         Red Bread Crossover Mod Userscript
// @namespace    https://github.com/VoltacceptYT/redbreadcrossover
// @version      v1.1.4
// @description  Install RBCM on the Cookie Clicker Web!
// @author       Void Drifter, Samantha Stahlke
// @icon         https://voltacceptyt.github.io/redbreadcrossover/img/modicon.png
// @updateURL    https://voltacceptyt.github.io/redbreadcrossover/RBCM.user.js
// @downloadURL  https://voltacceptyt.github.io/redbreadcrossover/RBCM.user.js
// @match        *://orteil.dashnet.org/cookieclicker/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const BASE = 'https://voltacceptyt.github.io/redbreadcrossover/img/';
  const CDN = 'https://cdn.dashnet.org/cookieclicker/img/';
  const MOD_ID = 'RedBreadCrossover';

  // Fractal engine achievements: [original name, original desc, mod name, mod desc]
  const ACH = [
    ['Self-contained', 'Have <b>1 fractal engine</b>.',
      'Red Bread Revolver', 'A western-themed third-person shooter game set in the 1880s. Follow bounty hunter Bread Harlow on his quest for revenge after the murder of his parents.'],
    ['Threw you for a loop', 'Have <b>50 fractal engines</b>.',
      'Red Bread Redemption', 'An epic action-adventure game set in the American frontier of 1911. Follow former outlaw John Toaston as he hunts down the remnants of his old gang in a world transitioning from lawlessness to order.'],
    ['The sum of its parts', 'Have <b>100 fractal engines</b>.',
      'Red Bread Redemption: Undead Rye-surrection', 'Follow John Toaston as he battles a zombie plague that has ravaged the frontier, seeking a cure to save his family and the world from the undead.'],
    ['Bears repeating', 'Have <b>150 fractal engines</b>.',
      'Red Bread Redemption II', "An epic tale of life in America's unforgiving heartland in 1899. Follow outlaw Arthur Baguette and the Van der Loaf gang as they navigate the decline of the Wild West, facing federal agents, bounty hunters, and internal conflicts."],
    ['More of the same', 'Have <b>200 fractal engines</b>.',
      'Red Bread Redemption Online', 'Experience the vast, open world of the American frontier in Red Bread Redemption Online. Create your own character, form posses, and embark on thrilling adventures, from hunting and fishing to battling outlaws and uncovering hidden treasures.']
  ];

  // Wait for the game to be fully loaded before registering the mod.
  function boot() {
    if (typeof Game === 'undefined' || !Game.ready || !Game.Objects || !Game.Loader || typeof Game.registerMod !== 'function') {
      setTimeout(boot, 500);
      return;
    }
    if (Game.mods && Game.mods[MOD_ID]) return; // already registered
    register();
  }

  function readFlag(key) {
    // Default to ON when never set (JSON.parse(null) would give null = off)
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return true;
      return !!JSON.parse(raw);
    } catch (e) {
      return true;
    }
  }

  function register() {
    Game.registerMod(MOD_ID, {
      init: function () {
        if (!Game.Loader.replaced) Game.Loader.replaced = [];

        /* ---------- Buffs ---------- */
        new Game.buffType('goldenSaddle', function () {
          return {
            name: 'Golden Saddle',
            desc: 'Ride into the sunset with a golden saddle. Doubles the cookies earned from clicking for 3.14 minutes.',
            icon: [0, 0, BASE + 'buffIcons.png'],
            time: (3.14 * 60) * Game.fps,
            multClick: 2
          };
        });

        new Game.buffType('frontierSpirit', function () {
          return {
            name: 'Frontier Spirit',
            desc: 'Embrace the rugged determination of the frontier. All buildings produce cookies 22.5% faster for 6.25 minutes',
            icon: [0, 1, BASE + 'buffIcons.png'],
            time: (6.25 * 60) * Game.fps,
            power: 1.225
          };
        });

        new Game.buffType('outlawsFortune', function () {
          return {
            name: "Outlaw's Fortune",
            desc: 'Harness the spirit of the Wild West and watch your cookie production soar! Gain a 36.7% increase in cookie output for 4.17 minutes.',
            icon: [0, 2, BASE + 'buffIcons.png'],
            time: (4.17 * 60) * Game.fps,
            multCpS: 1.367
          };
        });

        /* ---------- Edge-scroll for the building row ---------- */
        const container = document.getElementById('rowCanvas15');
        if (container) {
          const scrollSpeed = 2;
          let scrollInterval = null;
          const startScrolling = (direction) => {
            if (scrollInterval) return;
            scrollInterval = setInterval(() => { container.scrollLeft += direction * scrollSpeed; }, 16);
          };
          const stopScrolling = () => { clearInterval(scrollInterval); scrollInterval = null; };

          container.addEventListener('mousemove', (event) => {
            const rect = container.getBoundingClientRect();
            const buffer = 50;
            if (event.clientX < rect.left + buffer) startScrolling(-1);
            else if (event.clientX > rect.right - buffer) startScrolling(1);
            else stopScrolling();
          });
          container.addEventListener('mouseleave', stopScrolling);
        }

        /* ---------- Rename helpers ---------- */
        Game.Loader.RenameBuilding = function (buildingIndex, newName, newDesc) {
          const b = Game.ObjectsById[buildingIndex];
          if (!b) { console.log('[RBCM] Invalid building index'); return; }
          b.dname = newName;
          b.displayName = newName;
          b.bsingle = newName;
          b.single = newName;
          b.name = newName;
          b.plural = newName + 's';
          b.bplural = newName + 's';
          b.desc = newDesc;
        };

        Game.Loader.RenameAchievement = function (id, newName, newDesc) {
          const a = Game.AchievementsById[id];
          if (!a) { console.log('[RBCM] Invalid achievement index'); return; }
          a.dname = newName;
          a.displayName = newName;
          a.name = newName;
          a.ddesc = newDesc;
          a.desc = newDesc;
          a.baseDesc = newDesc;
        };

        // Resolve achievement IDs by their original names (falls back to the old hardcoded IDs)
        const achIds = ACH.map((a, i) => {
          const found = Game.Achievements[a[0]];
          return found ? found.id : 413 + i;
        });

        // Building index: look up by original name, fall back to 15
        const fractal = Game.Objects['Fractal engine'];
        const BUILDING_ID = fractal ? fractal.id : 15;

        /* ---------- Loader.Replace (kept, but Loader.Load is no longer overridden) ---------- */
        Game.Loader.Replace = function (old, newer) {
          if (!this.assets[old]) this.Load([old]);
          const img = new Image();
          if (!Game.local) img.crossOrigin = 'anonymous';
          img.src = (newer.indexOf('/') !== -1) ? newer : this.domain + newer;
          img.alt = newer;
          img.onload = bind(this, this.onLoad);
          this.assets[old] = img;
          this.replaced[old] = newer;
        };

        /* ---------- Apply / toggle ---------- */
        function applyAchievements(on) {
          ACH.forEach((a, i) => {
            if (on) Game.Loader.RenameAchievement(achIds[i], a[2], a[3]);
            else Game.Loader.RenameAchievement(achIds[i], a[0], a[1]);
          });
        }

        function applyBuildings(on) {
          if (on) {
            Game.Loader.Replace('fractalEngine.png', BASE + 'wildwest.png');
            Game.Loader.Replace('fractalEngineBackground.png', BASE + 'bg_wildwest.png');
            Game.Loader.RenameBuilding(BUILDING_ID, 'Wild West', 'Hybridizes the Red Bread Universe to more produce cookies.');
          } else {
            Game.Loader.Replace('fractalEngine.png', CDN + 'fractalEngine.png');
            Game.Loader.Replace('fractalEngineBackground.png', CDN + 'fractalEngineBackground.png');
            Game.Loader.RenameBuilding(BUILDING_ID, 'Fractal engine', 'Turns cookies into even more cookies.');
          }
          Game.storeToRefresh = 1;
        }

        Game.customAchievementsEnabled = readFlag('RedBreadAchivements');
        Game.customBuildingsEnabled = readFlag('RedBreadBuildings');
        applyAchievements(Game.customAchievementsEnabled);
        applyBuildings(Game.customBuildingsEnabled);

        Game.toggleRedBreadCrossoverAchievements = function () {
          Game.customAchievementsEnabled = !Game.customAchievementsEnabled;
          try { localStorage.setItem('RedBreadAchivements', JSON.stringify(Game.customAchievementsEnabled)); } catch (e) {}
          applyAchievements(Game.customAchievementsEnabled);
          Game.UpdateMenu();
        };

        Game.toggleRedBreadCrossoverBuildings = function () {
          Game.customBuildingsEnabled = !Game.customBuildingsEnabled;
          try { localStorage.setItem('RedBreadBuildings', JSON.stringify(Game.customBuildingsEnabled)); } catch (e) {}
          applyBuildings(Game.customBuildingsEnabled);
          Game.UpdateMenu();
        };

        /* ---------- Options menu ---------- */
        function buildMenuSection() {
          if (Game.onMenu !== 'prefs') return;
          const menu = document.getElementById('menu');
          if (!menu || menu.querySelector('.RedBreadCrossover')) return;

          const section = document.createElement('div');
          section.className = 'block';
          section.style.padding = '0px';
          section.style.margin = '8px 4px';
          section.innerHTML =
            '<div class="subsection RedBreadCrossover">' +
            '<div class="title">Red Bread Crossover (RBCM)</div>' +
            '<div id="RedBreadCrossoverAchivements" class="listing"><a class="option ' +
            (Game.customAchievementsEnabled ? 'RedBreadCrossoverDisabled' : 'RedBreadCrossoverEnabled') +
            '" onclick="Game.toggleRedBreadCrossoverAchievements();">' +
            (Game.customAchievementsEnabled ? 'Disable' : 'Enable') + ' Red Bread Crossover Achievements</a></div>' +
            '<div id="RedBreadCrossoverBuildings" class="listing"><a class="option ' +
            (Game.customBuildingsEnabled ? 'RedBreadCrossoverDisabled' : 'RedBreadCrossoverEnabled') +
            '" onclick="Game.toggleRedBreadCrossoverBuildings();">' +
            (Game.customBuildingsEnabled ? 'Disable' : 'Enable') + ' Red Bread Crossover Buildings</a></div>' +
            '</div>';

          const heightDiv = menu.querySelector('div[style*="height:128px"]');
          if (heightDiv && heightDiv.parentNode) {
            heightDiv.parentNode.insertBefore(section, heightDiv);
          } else {
            // Fallback if the spacer element changed: append to the last column/container
            const target = menu.childNodes[2] || menu;
            target.insertBefore(section, target.lastChild);
          }
        }

        if (Array.isArray(Game.customOptionsMenu)) {
          Game.customOptionsMenu.push(buildMenuSection);
        } else {
          const originalUpdateMenu = Game.UpdateMenu;
          Game.UpdateMenu = function () {
            originalUpdateMenu.apply(this, arguments);
            try { buildMenuSection(); } catch (e) { console.error('[RBCM] menu error', e); }
          };
        }

        /* ---------- Styles ---------- */
        const style = document.createElement('style');
        style.innerHTML = `
          @import url('https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,900;1,900&display=swap');

          .RedBreadCrossover { font-family: "Merriweather", serif; font-weight: 900; }

          .RedBreadCrossoverEnabled, a.option.RedBreadCrossoverEnabled { color: #0c0; border-color: #0c0; }
          a.option.RedBreadCrossoverEnabled:hover { border-color: #3f3; color: #3f3; }
          a.option.RedBreadCrossoverEnabled:active { background-color: #300; }

          .RedBreadCrossoverDisabled, a.option.RedBreadCrossoverDisabled { color: #c00; border-color: #c00; }
          a.option.RedBreadCrossoverDisabled:hover { border-color: #f33; color: #f33; }
          a.option.RedBreadCrossoverDisabled:active { background-color: #300; }

          .product .icon, .product .icon.off, .tinyProductIcon {
            background-image: url(${BASE}buildings.png);
          }
        `;
        document.head.appendChild(style);

        /* ---------- Welcome, icons, art ---------- */
        Game.grandmaNames = ['John Toaston', 'Arthur Baguette', 'Bread Harlow', 'Dutch Van der Loaf', 'Micah Stale', 'Lenny Sunbaked'];
        const greetingName = Game.grandmaNames[Math.floor(Math.random() * Game.grandmaNames.length)];
        Game.Notify('Welcome to Red Bread Crossover!', greetingName + ' was waiting for you.', [16, 5, BASE + 'modicon.png']);

        Game.Loader.Replace('icons.png', BASE + 'icons.png');

        if (fractal && fractal.art) {
          fractal.art.w = 64;
          fractal.art.xV = 0;
          fractal.art.y = 32;
          fractal.art.yV = 0;
        }

        for (const i in Game.Achievements) {
          const it = Game.Achievements[i];
          if (it.id >= 413 && it.id <= 428 && it.icon) {
            it.icon = [it.icon[0], it.icon[1], BASE + 'icons.png'];
          }
        }

        Game.storeToRefresh = 1;
      },
      save: function () { return ''; },
      load: function (str) { }
    });
  }

  boot();
})();

//Your Not Supposed to be Here...
