// ==UserScript==
// @name         Torn Armoury Loan Button
// @namespace    https://github.com/SOLiNARY
// @version      0.8.1
// @description  Adds a chip to every organized crime role that needs an armoury item, showing the item, how many are free and whether the member already has one. The faction armoury tab then lists every role still missing its item with a Loan button on each, so one press loans the right item to the right member. Give it a limited API key and it reads the armoury and the crimes straight from Torn, so counts stay right without opening each armoury section. After an update, a "What's new" popup lists what changed.
// @author       Ramin Quluzade, Silmaril [2665762]
// @license      MIT License
// @match        https://www.torn.com/factions.php*
// @match        https://torn.com/factions.php*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=torn.com
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// @grant        unsafeWindow
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    // ---- "What's new" popup ----------------------------------------------------------------
    // Every Silmaril script on the page shares one popup: whichever runs first builds it, and
    // the rest append their own section. A crimes page carrying eight of these scripts therefore
    // shows one panel, not eight. The DOM is the channel because userscript sandboxes cannot see
    // each other's globals, and it needs no grants beyond what each script already asks for.

    const SCRIPT_VERSION = "0.8.1";  // keep in sync with @version above
    const WHATS_NEW_NAME = "Armoury Loan Button";
    const WHATS_NEW_KEY = "silmaril-armoury-loan-button-last-seen-version";
    // Newest release first. Every release above the version last seen is shown at once, so
    // updating across several versions still reports the whole gap. A release marked
    // `silent: true` is left out of that and never opens the popup by itself; it is listed
    // only when the popup is opened from the menu. Leaving the flag off means false.
    const CHANGELOG = [
        {
            version: "0.8.0",
            date: "2026-12-04",
            changes: [
            'Loans are now sent from the armoury tab only, as Torn&rsquo;s script rules require, and clicking a chip on the crimes tab takes you there.',
            'The armoury tab lists every crime role still missing its item, with a Loan button that loans one item per press.'
            ]
        },
        {
            version: "0.7.2",
            date: "2026-12-01",
            silent: true,
            changes: [
                'On Torn PDA, the armoury is read with the API key you gave Torn PDA, so you no longer have to type one on every page.'
            ]
        },
        {
            version: "0.7.1",
            date: "2026-11-27",
            silent: true,
            changes: [
                'Loan confirmations now check who still holds the role and whether they still need the item.',
                'Armoury refreshes remove depleted stock, and a loan only counts after Torn confirms it.',
                'Your API key uses private script storage where available.'
            ]
        },
        {
            version: "0.7.0",
            date: "2026-10-27",
            changes: [
            'Loaning the missing items for a crime now takes one press per loan, as Torn&rsquo;s scripting rules require. The list ticks each one off and shows which comes next.',
            'The API key prompt now says where your key goes: it stays in this browser and is only sent to the Torn API.'
            ]
        },
        {
            version: "0.6.9",
            date: "2026-10-20",
            silent: true,
            changes: [
            'Minor updates now arrive quietly: they are listed here, but no longer open this popup on their own.'
            ]
        },
        {
            version: "0.6.5",
            date: "2026-09-10",
            changes: [
            'Fixed: chips would not appear for anyone using the &ldquo;Honor&rdquo; name badges. Torn draws those names differently, and the script only knew how to read the plain kind.'
            ]
        },
        {
            version: "0.6.4",
            date: "2026-09-09",
            changes: [
            'The API key has a home at last. Your script manager&rsquo;s menu for this page now carries &ldquo;Set up API key&rdquo;, beside the &ldquo;What&rsquo;s new&rdquo; entry, so it no longer has to be typed into a chip.'
            ]
        },
        {
            version: "0.6.2",
            date: "2026-09-09",
            changes: [
            'Chips now appear on phones and in script managers that keep scripts at arm&rsquo;s length from the page. The script used to learn what each role needs by listening to the page, which does not always work; with an API key set it can now ask Torn directly instead.',
            'No hovering needed anywhere. A role never hovered, in a browser where listening works, gets its chip too.',
            'With a key set, the chips come up as soon as the page does rather than after a pause, and keep up on their own as roles are filled and people get hold of their kit.'
            ]
        },
        {
            version: "0.6.1",
            date: "2026-09-09",
            changes: [
            'Fixed: on a narrow screen every chip could disappear. Torn shortens the crime tab names there, and the script was hiding the chips whenever it did not recognise one.'
            ]
        },
        {
            version: "0.6.0",
            date: "2026-09-08",
            changes: [
            'The armoury no longer has to be opened for weapons and armour. Click a chip that says Armoury, give it a limited API key, and the chips read what is free straight from Torn.',
            'Items that stack, such as medical and tools, still need the armoury opened once each: Torn counts those over the API but never says which copy to loan. The chip says how many are free and takes you there.',
            'Counts cover the whole stack now, not only the copies the armoury page happened to have on screen.',
            'A free stack of medical items no longer shows as none free.',
            'A role whose item has never been seen says what it is waiting for: a key, a read in progress, or whatever Torn said when the read failed. Clicking it acts on that.'
            ]
        },
        {
            version: "0.5.0",
            date: "2026-09-04",
            changes: [
            'The Loan button leaves the slot menu. Every occupied role that needs an item now carries a chip under the member name, showing the item and how many are free.',
            'Loans can go to anyone, not just you. The chip loans to whoever holds that role. Your own role still loans in one click, and any other role asks for confirmation first.',
            'A line above each crime counts the roles still missing kit, and hands the whole crew over in one confirmed step.',
            'Failures stay on the slot until you retry them instead of vanishing with the menu, and the messages are written for players rather than for the console.',
            'Nothing needs hovering any more. The chips read the crime list the page already loads, so they know which item every role needs and who is already carrying one.',
            'A role whose player already has the item no longer offers a loan. It shows a quiet green mark instead, so the raised chips are only the people still missing kit.'
            ]
        },
        {
            version: "0.4.1",
            date: "2026-09-03",
            changes: [
            'New: this popup. After an update it lists what changed, then stays quiet until the next one.'
            ]
        }
    ];

    const WHATS_NEW_HOST_ID = "silmaril-whatsnew";
    const WHATS_NEW_STYLE_ID = "silmaril-whatsnew-style";
    // Long enough for scripts that start together to land in one panel, short enough to feel
    // like part of the page load.
    const WHATS_NEW_OPEN_DELAY_MS = 150;

    try {
        GM_registerMenuCommand("Set up API key", function(){ if (promptForApiKey()) { syncArmoury(true); syncCrimes(true); } });
        GM_registerMenuCommand("Forget API key", function(){ forgetApiKey(); scheduleScan(); });
        GM_registerMenuCommand("Refresh armoury now", function(){ syncArmoury(true); });
        GM_registerMenuCommand("What's new", function(){ showWhatsNew(CHANGELOG); });
    } catch (error) {
        // No menu host (an ungranted script, or Torn PDA). The popup still appears on update.
    }

    maybeShowWhatsNew();

    function compareVersions(left, right){
        // Non-numeric tails such as the ".pda" suffix compare as 0, which keeps 0.3.5.pda and
        // 0.3.6.pda in the right order.
        let leftParts = String(left).split('.').map(function(part){ return parseInt(part, 10) || 0; });
        let rightParts = String(right).split('.').map(function(part){ return parseInt(part, 10) || 0; });
        for (let i = 0; i < Math.max(leftParts.length, rightParts.length); i++){
            let difference = (leftParts[i] ?? 0) - (rightParts[i] ?? 0);
            if (difference !== 0){
                return difference < 0 ? -1 : 1;
            }
        }
        return 0;
    }

    function maybeShowWhatsNew(){
        let lastSeen;
        try {
            lastSeen = localStorage.getItem(WHATS_NEW_KEY);
        } catch (error) {
            return;
        }
        if (lastSeen === SCRIPT_VERSION){
            return;
        }
        // No stored version means one of two things: a brand-new install, or — far more often,
        // because this is the first release of every script to carry the popup — a long-standing
        // user whose key simply never existed. The two are indistinguishable from here, so the
        // notes get shown rather than swallowed. Staying silent would hide this release from
        // everyone who already had the script.
        let unseen = lastSeen == null
            ? CHANGELOG
            : CHANGELOG.filter(function(release){ return compareVersions(release.version, lastSeen) > 0; });
        // Silent releases wait for the menu: they never open the popup, and stay out of it when
        // another release does.
        unseen = unseen.filter(function(release){ return !release.silent; });
        if (unseen.length === 0){
            rememberWhatsNewSeen();
            return;
        }
        showWhatsNew(unseen);
    }

    function rememberWhatsNewSeen(){
        try {
            localStorage.setItem(WHATS_NEW_KEY, SCRIPT_VERSION);
        } catch (error) {
            // A blocked localStorage only means the popup returns on the next page load.
        }
    }

    // Scripts that run at document-start have no body to attach to yet.
    function whenBodyReady(run){
        if (document.body != null){
            run();
            return;
        }
        document.addEventListener('DOMContentLoaded', run, { once: true });
    }

    // Injected directly rather than through GM_addStyle, so the popup carries no grant
    // requirements of its own. Selectors are id-scoped to outrank Torn's own styles.
    function ensureWhatsNewStyle(){
        if (document.getElementById(WHATS_NEW_STYLE_ID) != null){
            return;
        }
        const style = document.createElement('style');
        style.id = WHATS_NEW_STYLE_ID;
        style.textContent =
            '#silmaril-whatsnew{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:2147483000;' +
                'justify-content:center;align-items:flex-start;overflow:auto;padding:24px 12px;box-sizing:border-box;' +
                'font-family:Arial,Helvetica,sans-serif}' +
            '#silmaril-whatsnew.swn-open{display:flex}' +
            '#silmaril-whatsnew .swn-panel{background:#1f1f1f;color:#e6e6e6;width:100%;max-width:420px;' +
                'border:1px solid #666;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6);padding:16px 18px;' +
                'box-sizing:border-box;font-size:13px;line-height:1.5;text-align:left}' +
            '#silmaril-whatsnew .swn-title{margin:0 0 14px;font-size:15px;font-weight:bold;color:#fff;display:flex;' +
                'justify-content:space-between;align-items:center}' +
            '#silmaril-whatsnew .swn-close{cursor:pointer;color:#bbb;font-size:22px;line-height:1;padding:0 2px}' +
            '#silmaril-whatsnew .swn-close:hover{color:#fff}' +
            '#silmaril-whatsnew .swn-script{margin:0 0 16px}' +
            '#silmaril-whatsnew .swn-script:last-of-type{margin-bottom:0}' +
            '#silmaril-whatsnew .swn-name{margin:0 0 7px;padding-bottom:5px;font-size:13px;font-weight:bold;color:#fff;' +
                'border-bottom:1px solid #3a3a3a}' +
            '#silmaril-whatsnew .swn-release{margin:0 0 9px}' +
            '#silmaril-whatsnew .swn-release:last-child{margin-bottom:0}' +
            '#silmaril-whatsnew .swn-relhead{display:flex;align-items:baseline;gap:8px;margin:0 0 4px}' +
            '#silmaril-whatsnew .swn-ver{background:#2e7d32;color:#fff;border-radius:10px;padding:1px 8px;font-size:10px;' +
                'letter-spacing:.04em;font-weight:bold}' +
            '#silmaril-whatsnew .swn-date{color:#8a8a8a;font-size:11px;margin-left:auto}' +
            '#silmaril-whatsnew .swn-items{margin:0;padding-left:18px;color:#cfcfcf;list-style:disc}' +
            '#silmaril-whatsnew .swn-items li{margin:0 0 5px}' +
            '#silmaril-whatsnew code{background:#000;padding:1px 4px;border-radius:3px;color:#cfc;' +
                'font-family:Consolas,Monaco,monospace;font-size:12px}' +
            '#silmaril-whatsnew .swn-foot{margin:14px 0 0;padding-top:10px;border-top:1px solid #3a3a3a;' +
                'font-size:11px;line-height:1.5;color:#8a8a8a}' +
            '#silmaril-whatsnew .swn-actions{display:flex;justify-content:flex-end;margin-top:12px}' +
            '#silmaril-whatsnew .swn-ok{cursor:pointer;padding:7px 18px;border-radius:5px;border:1px solid #2e7d32;' +
                'background:#2e7d32;color:#fff;font-size:13px;font-family:inherit}' +
            '#silmaril-whatsnew .swn-ok:hover{background:#38963d}';
        (document.head ?? document.documentElement).appendChild(style);
    }

    function ensureWhatsNewHost(){
        let host = document.getElementById(WHATS_NEW_HOST_ID);
        if (host != null){
            return host;
        }
        host = document.createElement('div');
        host.id = WHATS_NEW_HOST_ID;
        host.innerHTML =
            '<div class="swn-panel" role="dialog" aria-modal="true" aria-label="What&rsquo;s new">' +
                '<div class="swn-title">What&rsquo;s new<span class="swn-close" title="Close" role="button" tabindex="0">&times;</span></div>' +
                '<div class="swn-sections"></div>' +
                // How the popup itself works belongs to the popup, not repeated in every
                // script's changelog.
                '<p class="swn-foot">One popup covers every Silmaril script on this page. ' +
                    'Where your script manager offers a menu, you can re-open it from there.</p>' +
                '<div class="swn-actions"><button type="button" class="swn-ok">Got it</button></div>' +
            '</div>';
        document.body.appendChild(host);
        // Dismissing by any route counts as read for every script in the panel — the popup must
        // never nag — so the close is broadcast and each contributor records its own version.
        const dismiss = function(){
            host.classList.remove('swn-open');
            host.dispatchEvent(new CustomEvent('silmaril-whatsnew-dismiss'));
        };
        host.querySelector('.swn-close').addEventListener('click', dismiss);
        host.querySelector('.swn-ok').addEventListener('click', dismiss);
        host.addEventListener('click', function(event){ if (event.target === host){ dismiss(); } });
        document.addEventListener('keydown', function(event){
            if (event.key === 'Escape' && host.classList.contains('swn-open')){ dismiss(); }
        });
        return host;
    }

    function renderWhatsNewRelease(release){
        // Entries are literals defined in this file, so their inline markup is intentional.
        return '<div class="swn-release">' +
                   '<div class="swn-relhead"><span class="swn-ver">v' + release.version + '</span>' +
                       '<span class="swn-date">' + release.date + '</span></div>' +
                   '<ul class="swn-items">' +
                       release.changes.map(function(change){ return '<li>' + change + '</li>'; }).join('') +
                   '</ul>' +
               '</div>';
    }

    function showWhatsNew(releases){
        if (releases.length === 0){
            return;
        }
        whenBodyReady(function(){
            ensureWhatsNewStyle();
            const host = ensureWhatsNewHost();
            const sections = host.querySelector('.swn-sections');
            // Re-opening from the menu must not stack a second copy of this script's section.
            let section = sections.querySelector('[data-swn-script="' + WHATS_NEW_KEY + '"]');
            if (section == null){
                section = document.createElement('div');
                section.className = 'swn-script';
                section.setAttribute('data-swn-script', WHATS_NEW_KEY);
                sections.appendChild(section);
                host.addEventListener('silmaril-whatsnew-dismiss', rememberWhatsNewSeen);
            }
            section.innerHTML = '<div class="swn-name">' + WHATS_NEW_NAME + '</div>' +
                                releases.map(renderWhatsNewRelease).join('');
            setTimeout(function(){ host.classList.add('swn-open'); }, WHATS_NEW_OPEN_DELAY_MS);
        });
    }


    const LOG_PREFIX = '[TornArmouryLoanButton]';
    const ITEMS_KEY = 'silmaril-armoury-loan-items';
    const SLOT_ITEMS_KEY = 'silmaril-armoury-loan-slots';
    const RFCV_KEY = 'silmaril-armoury-loan-rfcv';
    const RFCV_ARG = 'rfcv=';
    const ITEM_CATS_KEY = 'silmaril-armoury-loan-cats';
    const API_KEY_KEY = 'silmaril-armoury-loan-apikey';
    const API_SYNC_KEY = 'silmaril-armoury-loan-api-sync';
    // Who holds which role and what it needs, written by the crimes tab for the armoury
    // tab to loan from.
    const CREW_KEY = 'silmaril-armoury-loan-crew';
    const API_URL = 'https://api.torn.com/v2/faction/inventory';
    const CRIMES_URL = 'https://api.torn.com/v2/faction/crimes';
    // How often the crimes page is re-read while it is open. Roles get filled and people
    // get hold of their kit while somebody is sitting on the planning screen, and this is
    // what notices.
    const CRIMES_TTL_MS = 60 * 1000;
    // A read that told us nothing new is not worth repeating at the same rate. It happens
    // when a crime is one Torn does not list as available, or a role this cannot match.
    const CRIMES_IDLE_MS = 10 * 60 * 1000;
    const CRIMES_PAGE_SIZE = 100;
    const API_KEY_LENGTH = 16;
    // Torn serves one category per call and will not say which one an item lives in, so
    // an item nothing has seen yet can only be found by sweeping. The order is the one
    // organized crimes ask for most often, because the sweep stops as soon as everything
    // the chips are waiting for has turned up; once an item has been found, its category
    // is remembered and later reads ask for that alone.
    const API_CATEGORIES = ['temporary', 'medical', 'drugs', 'utilities', 'weapons',
        'armor', 'consumables', 'boosters', 'loot'];
    const API_PAGE_SIZE = 100;
    // A faction holding more than six hundred distinct items in one category does not
    // exist; the cap is only there so a broken answer cannot loop for ever.
    const API_MAX_PAGES = 6;
    const API_GAP_MS = 250;
    // Torn caches this selection for an hour, so syncing faster than this would mostly
    // re-read the same answer.
    const API_SYNC_TTL_MS = 10 * 60 * 1000;
    // A failed read waits far less than a good one, so fixing a key or waiting out a
    // rate limit does not mean sitting through the full interval.
    const API_RETRY_MS = 2 * 60 * 1000;
    const USER_ID_KEYS = ['userID', 'userId', 'user_id', 'playerId', 'playerID', 'uid'];
    const USER_NAME_KEYS = ['playername', 'playerName', 'username', 'userName', 'user_name'];

    addStyle(`
/* The chip that replaces the old menu button. It lives in the slot body, under the
   member name, on every occupied role whose item this script knows about. */
.silmaril-chip-wrap {
    position: relative;
    display: block;
    width: 100%;
    margin-top: 6px;
    container-type: inline-size;
}

/* The chip is appended to the slot wrapper, which Torn lays out as a column. This is
   only a guard for the day that changes: a row parent is told to wrap so the chip still
   gets a line of its own instead of sharing the member name's. */
:has(> .silmaril-chip-wrap) {
    flex-wrap: wrap;
}

.silmaril-chip {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    height: 24px;
    margin: 0;
    padding: 0 7px;
    box-sizing: border-box;
    border: 1px solid #171717;
    border-radius: 3px;
    color: #eaeaea;
    background: linear-gradient(180deg, #5f5f5f 0%, #454545 50%, #3b3b3b 51%, #313131 100%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14);
    font-family: Arial, Helvetica, sans-serif;
    text-decoration: none;
    cursor: pointer;
    -webkit-appearance: none;
    appearance: none;
}

.silmaril-chip:hover {
    background: linear-gradient(180deg, #6d6d6d 0%, #505050 50%, #464646 51%, #3a3a3a 100%);
}

.silmaril-chip .silmaril-chip-art {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    object-fit: contain;
}

.silmaril-chip .silmaril-chip-stack {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    overflow: hidden;
}

.silmaril-chip .silmaril-chip-lbl {
    min-width: 0;
    text-align: left;
    font-size: 10px;
    font-weight: bold;
    letter-spacing: .09em;
    text-transform: uppercase;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.silmaril-chip .silmaril-chip-cnt {
    flex-shrink: 0;
    font-size: 10px;
    font-weight: bold;
    color: #a8a8a8;
}

/* Your own role. The outline is the blue Torn uses for member names, and it is the
   only chip that loans without asking first. */
.silmaril-chip.silmaril-mine {
    border-color: #5c86a8;
}

/* Already has one: flat, unraised, not a button. */
.silmaril-chip.silmaril-out,
.silmaril-chip.silmaril-out:hover {
    background: rgba(55, 178, 77, .13);
    border-color: #2f5b34;
    color: #a8ceac;
    box-shadow: none;
    cursor: default;
}

.silmaril-chip.silmaril-gone,
.silmaril-chip.silmaril-gone:hover {
    background: linear-gradient(180deg, #3b3b3b 0%, #2e2e2e 100%);
    color: #888888;
    box-shadow: none;
    cursor: default;
}

.silmaril-chip.silmaril-cold,
.silmaril-chip.silmaril-cold:hover {
    background: rgba(0, 0, 0, .18);
    border: 1px dashed #79874f;
    color: #cfdba4;
    box-shadow: none;
}

.silmaril-chip.silmaril-fail,
.silmaril-chip.silmaril-fail:hover {
    background: linear-gradient(180deg, #8a4040 0%, #6c3030 50%, #5f2a2a 51%, #4e2222 100%);
    border-color: #300f0f;
    color: #ffe4e4;
}

.silmaril-chip .silmaril-chip-ico {
    flex-shrink: 0;
    display: flex;
    align-items: center;
}

@keyframes silmaril-spin { to { transform: rotate(360deg); } }

.silmaril-spin {
    animation: silmaril-spin 1.1s linear infinite;
    transform-origin: 50% 50%;
}

/* One line above each crime's slot row, answering "who still has no kit". */
.silmaril-itembar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 8px;
    padding: 5px 8px;
    box-sizing: border-box;
    border: 1px solid #1a1a1a;
    border-radius: 3px;
    background: rgba(0, 0, 0, .22);
}

.silmaril-itembar .silmaril-ib-l {
    flex: 1;
    min-width: 0;
    font-size: 10px;
    color: #a8a8a8;
    font-family: Arial, Helvetica, sans-serif;
}

.silmaril-itembar .silmaril-ib-l b {
    color: #e8e8e8;
}

.silmaril-btn {
    height: 20px;
    margin: 0;
    padding: 0 9px;
    box-sizing: border-box;
    border: 1px solid #171717;
    border-radius: 3px;
    color: #eaeaea;
    background: linear-gradient(180deg, #5f5f5f 0%, #454545 50%, #3b3b3b 51%, #313131 100%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14);
    font: bold 10px/1 Arial, Helvetica, sans-serif;
    letter-spacing: .08em;
    text-transform: uppercase;
    cursor: pointer;
    -webkit-appearance: none;
    appearance: none;
}

.silmaril-btn:hover {
    background: linear-gradient(180deg, #6d6d6d 0%, #505050 50%, #464646 51%, #3a3a3a 100%);
}

.silmaril-btn.silmaril-go {
    background: linear-gradient(180deg, #47844c 0%, #35693b 50%, #2d5c33 51%, #244d29 100%);
    border-color: #12300f;
    color: #e6f7e7;
}

.silmaril-btn.silmaril-go:hover {
    background: linear-gradient(180deg, #529459 0%, #3d7645 50%, #35693b 51%, #2b5a31 100%);
}

.silmaril-btn.silmaril-ghost {
    background: none;
    border-color: #3a3a3a;
    color: #a5a5a5;
    box-shadow: none;
}

.silmaril-btn.silmaril-ghost:hover {
    background: rgba(255, 255, 255, .05);
}

/* The list on the armoury tab: every role still missing its item, one Loan button
   each. It sits at the top of the armoury tab, so it is gone with the tab. */
.silmaril-panel {
    margin: 0 0 10px;
    box-sizing: border-box;
    border: 1px solid #1a1a1a;
    border-radius: 3px;
    background: rgba(0, 0, 0, .22);
    font-family: Arial, Helvetica, sans-serif;
    color: #e8e8e8;
}

.silmaril-panel .silmaril-ph {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border-bottom: 1px solid #262626;
}

.silmaril-panel .silmaril-pt {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    font-weight: bold;
    color: #f2f2f2;
}

.silmaril-panel .silmaril-ps {
    margin-left: 6px;
    font-size: 10px;
    font-weight: normal;
    color: #8f8f8f;
}

.silmaril-panel .silmaril-r {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-top: 1px solid #232323;
}

.silmaril-panel .silmaril-r:first-child {
    border-top: none;
}

/* The role the player came here for. */
.silmaril-panel .silmaril-r.silmaril-next {
    background: rgba(92, 134, 168, .14);
    box-shadow: inset 2px 0 0 #5c86a8;
}

.silmaril-panel .silmaril-rt {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.silmaril-panel .silmaril-it,
.silmaril-panel .silmaril-rc,
.silmaril-panel .silmaril-re {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.silmaril-panel .silmaril-it {
    font-size: 11px;
    font-weight: bold;
    color: #d8d8d8;
}

.silmaril-panel .silmaril-rc {
    font-size: 10px;
    color: #8f8f8f;
}

.silmaril-panel .silmaril-to {
    color: #9ec9ee;
}

.silmaril-panel .silmaril-re {
    font-size: 10px;
    color: #e0806f;
}

.silmaril-panel .silmaril-ra {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 7px;
    font-size: 10px;
    color: #8f8f8f;
}

.silmaril-panel .silmaril-ra .silmaril-chip-ico {
    display: flex;
}

.silmaril-panel .silmaril-link {
    color: #74c0fc;
    font-size: 11px;
    font-weight: bold;
    text-decoration: none;
    cursor: pointer;
}

.silmaril-panel .silmaril-link:hover {
    text-decoration: underline;
}

.silmaril-panel .silmaril-r.silmaril-ok .silmaril-ra {
    color: #8bb08f;
}

.silmaril-panel .silmaril-r.silmaril-fail .silmaril-ra {
    color: #e0806f;
}

.silmaril-panel .silmaril-pf {
    padding: 6px 10px 8px;
    border-top: 1px solid #262626;
    font-size: 10px;
    line-height: 1.5;
    color: #8f8f8f;
}

.silmaril-panel .silmaril-notice {
    margin: 8px 10px;
}

/* One line for the whole page when Torn says these loans are not ours to give. */
.silmaril-notice {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 10px;
    padding: 7px 10px;
    box-sizing: border-box;
    border: 1px solid #2a2a2a;
    border-radius: 3px;
    background: rgba(0, 0, 0, .25);
    color: #9a9a9a;
    font: 11px/1.4 Arial, Helvetica, sans-serif;
}

/* The sub-line only exists on narrow layouts; hovering carries it everywhere else. */
.silmaril-chip .silmaril-chip-sub {
    display: none;
}

/* Torn PDA and other narrow layouts: no hover to fall back on, so the item name goes
   on the face of the chip. Every chip keeps the same floor, loanable or not, so a Loan
   chip and the "has item" chip beside it are the same height; a chip showing the item
   name on its own line grows past that floor on its own. */
@media (max-width: 800px) {
    .silmaril-chip {
        height: auto;
        min-height: 30px;
        gap: 8px;
        padding: 4px 9px;
    }

    .silmaril-chip .silmaril-chip-art {
        width: 22px;
        height: 22px;
    }

    .silmaril-chip .silmaril-chip-lbl {
        font-size: 11px;
    }

    .silmaril-chip .silmaril-chip-cnt {
        display: none;
    }

    .silmaril-chip .silmaril-chip-sub {
        display: block;
        font-size: 10px;
        color: #b0b0b0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .silmaril-chip.silmaril-out .silmaril-chip-sub {
        color: #8bb08f;
    }

    .silmaril-itembar .silmaril-btn {
        height: 30px;
    }

    .silmaril-panel .silmaril-btn {
        height: 30px;
        padding: 0 12px;
    }

    .silmaril-panel .silmaril-r {
        padding: 8px 10px;
    }

    .silmaril-panel .silmaril-link {
        padding: 8px 0;
        font-size: 12px;
    }
}

/* Whatever the viewport says, a slot can still be too narrow to carry two lines. The
   chip keeps the taller touch target and drops the sub-line rather than showing two
   clipped ones; the confirmation names the item and the person in full anyway. */
@container (max-width: 118px) {
    .silmaril-chip .silmaril-chip-sub {
        display: none;
    }
}
    `);

    // --- rfcv token ------------------------------------------------------------
    // The rfcv value changes from time to time, so it is captured from Torn's own
    // ajax traffic via PerformanceObserver (works in both page and isolated
    // userscript worlds), with the rfc_v cookie as the primary source.

    let capturedRfcv = null;

    function captureRfcvFromUrl(url) {
        if (typeof url !== 'string') return;
        const idx = url.indexOf(RFCV_ARG);
        if (idx < 0) return;
        const value = url.substring(idx + RFCV_ARG.length).split('&')[0];
        if (!value || value === capturedRfcv) return;
        capturedRfcv = value;
        try {
            localStorage.setItem(RFCV_KEY, value);
        } catch (e) { /* ignore quota errors */ }
    }

    try {
        performance.getEntriesByType('resource').forEach((entry) => captureRfcvFromUrl(entry.name));
        new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) captureRfcvFromUrl(entry.name);
        }).observe({ type: 'resource', buffered: true });
    } catch (e) {
        console.warn(`${LOG_PREFIX} PerformanceObserver unavailable:`, e);
    }

    function getCookie(name) {
        const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
        return match ? decodeURIComponent(match[1]) : null;
    }

    function getRfcv() {
        return getCookie('rfc_v') ?? capturedRfcv ?? localStorage.getItem(RFCV_KEY);
    }

    // --- armoury items cache ---------------------------------------------------

    function getStoredItems() {
        try {
            const parsed = JSON.parse(localStorage.getItem(ITEMS_KEY));
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function saveItems(items) {
        try {
            localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
        } catch (e) { /* ignore quota errors */ }
    }

    function getItemName(row) {
        const nameEl = row.querySelector('.name');
        if (!nameEl) return '';
        const clone = nameEl.cloneNode(true);
        clone.querySelectorAll('.qty').forEach((qty) => qty.remove());
        return clone.textContent.trim().replace(/\s*x$/i, '');
    }

    // Torn puts "active" on the row's leading action, not on the ones that are possible:
    // an item the faction can use leads with Use, so a shelf full of free syrup carries
    // an inactive Loan and used to be read as nothing free at all. The Loaned column is
    // the honest answer - it says "Available" or it names the borrower - and the action
    // only has to exist.
    function isRowLoanable(row) {
        const loanBtn = row.querySelector('.item-action [data-role="loan"], .item-action .loan');
        if (!loanBtn) return false;
        const loanedEl = row.querySelector('.loaned');
        if (!loanedEl) return false;
        const clone = loanedEl.cloneNode(true);
        clone.querySelectorAll('.t-show').forEach((label) => label.remove());
        return clone.textContent.trim().toLowerCase().includes('available');
    }

    // Stacked items are one row carrying a count - "Ipecac Syrup x74" - where a weapon is
    // one row per copy.
    function getRowQuantity(row) {
        const qty = parseInt(row.querySelector('.name .qty')?.textContent.trim() ?? '', 10);
        return Number.isFinite(qty) && qty > 0 ? qty : 1;
    }

    // A row that cannot be loaned may still say who has it. Where Torn does not link
    // the borrower this simply stays empty, and the chip offers the loan anyway rather
    // than claiming someone already has one.
    function getRowHolderId(row) {
        const link = row.querySelector('.loaned a[href*="XID="]');
        return link?.getAttribute('href')?.match(/XID=(\d+)/)?.[1] ?? null;
    }

    function sameList(a, b) {
        const left = a ?? [];
        const right = b ?? [];
        return left.length === right.length && left.every((value, i) => value === right[i]);
    }

    function itemsEqual(a, b) {
        if (!a || !b) return false;
        if (a.name !== b.name || a.type !== b.type) return false;
        if ((a.free ?? null) !== (b.free ?? null)) return false;
        return sameList(a.armoryIds, b.armoryIds) && sameList(a.holders, b.holders);
    }

    // How many copies are free, which is not the same as how many can be named. The page
    // counts only the rows it has drawn; the API counts every copy but names none of them
    // for a stacked item. Whichever source knows the larger number is the one to believe,
    // and it is never fewer than the copies actually named.
    function freeCount(entry) {
        const listed = entry?.armoryIds?.length ?? 0;
        const counted = entry?.free;
        return typeof counted === 'number' ? Math.max(counted, listed) : listed;
    }

    // Collects every armoury row currently rendered and remembers which armoury
    // ids of each item can be loaned right now. Items not rendered at the moment
    // (other categories/pages) keep their previously cached state.
    function scanArmoury() {
        const wraps = document.querySelectorAll('li .img-wrap[data-armoryid][data-itemid]');
        if (wraps.length === 0) return;

        const seen = {};
        for (const wrap of wraps) {
            const row = wrap.closest('li');
            const itemId = wrap.getAttribute('data-itemid');
            const armoryId = wrap.getAttribute('data-armoryid');
            if (!row || !itemId || !armoryId) continue;

            let entry = seen[itemId];
            if (!entry) {
                entry = seen[itemId] = {
                    name: getItemName(row),
                    type: row.querySelector('.type')?.textContent.trim() ?? '',
                    armoryIds: [],
                    holders: [],
                    free: 0
                };
            }
            if (isRowLoanable(row)) {
                if (!entry.armoryIds.includes(armoryId)) {
                    entry.armoryIds.push(armoryId);
                    // One id can stand for a whole shelf, so what is free is the count on
                    // the row rather than the number of ids collected.
                    entry.free += getRowQuantity(row);
                }
            } else {
                const holder = getRowHolderId(row);
                if (holder != null && !entry.holders.includes(holder)) entry.holders.push(holder);
            }
        }

        const stored = getStoredItems();
        let changed = false;
        for (const itemId of Object.keys(seen)) {
            if (!itemsEqual(stored[itemId], seen[itemId]) || stored[itemId].source === 'api') {
                stored[itemId] = { ...seen[itemId], source: 'page', updated: Date.now() };
                changed = true;
            }
        }
        if (changed) {
            saveItems(stored);
            console.log(`${LOG_PREFIX} Armoury cache updated:`, Object.keys(seen).length, 'item(s) on screen');
        }
    }

    // --- the armoury over the API ----------------------------------------------
    // Reading the armoury off the page costs the player a visit to it, and the answer
    // goes stale the moment somebody else loans something. Torn's API answers the same
    // question with no page load: one call per category returns every item, how many
    // copies are free, the uid of each free copy - the same id a loan is sent with -
    // and who is holding the rest.
    //
    // Two things about that answer shape the code below. Torn caches the selection for
    // an hour, so syncing is worth doing on a timer rather than on every scan; and a
    // copy already out on loan comes back as its own entry naming the borrower, so the
    // entries for one item are folded back together before they are stored. Opening the
    // armoury tab still overwrites all of this, because a page the player is looking at
    // is never stale.

    function readStored(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    // Torn PDA puts the player's own key in place of this placeholder before it runs the script.
    // PDA has no private storage, so a typed key lasts only for one page; PDA's own key needs
    // neither asking for nor storing.
    const pdaApiKey = '###PDA-APIKEY###';
    // GMforPDA implements the value functions with Torn's page storage.
    const isPda = validApiKey(pdaApiKey) || typeof PDA_httpGet === 'function' ||
        (typeof GM_info !== 'undefined' && /GMforPDA/i.test(GM_info?.scriptHandler));
    const privateKeyStorage = !isPda && typeof GM_getValue === 'function' && typeof GM_setValue === 'function' &&
        typeof GM_deleteValue === 'function';
    // Userscripts on Safari and Greasemonkey keep values only through the promise-based GM.*
    // calls. Without this the key lasted for one page there.
    const asyncKeyStorage = !isPda && !privateKeyStorage && typeof GM !== 'undefined' && GM != null &&
        typeof GM.getValue === 'function' && typeof GM.setValue === 'function';
    // A manager with no storage of its own keeps the key in the page, as before 0.7.1.
    const pageKeyStorage = !isPda && !privateKeyStorage && !asyncKeyStorage;
    // Set once a key is typed or forgotten here, so a late read of the saved one cannot undo it.
    let apiKeyChosen = false;
    let apiKey = loadApiKey();
    loadApiKeyFromAsyncStorage();
    // Why the last sync had nothing to show, so a missing key or a refused call reaches
    // the player instead of only the console.
    let apiNote = null;
    let apiSyncing = false;
    let apiRetryAt = 0;

    function hasApiKey() {
        return validApiKey(apiKey);
    }

    // Outside PDA the placeholder stays as written, and it is 16 characters long too.
    function validApiKey(value) {
        return typeof value === 'string' && value.length === API_KEY_LENGTH && !value.includes('PDA-APIKEY');
    }

    function loadApiKey() {
        const legacy = readStored(API_KEY_KEY);
        let key = legacy;
        try {
            if (privateKeyStorage) {
                key = GM_getValue(API_KEY_KEY, null) || legacy;
                if (key && key === legacy) GM_setValue(API_KEY_KEY, key);
            }
        } catch (e) { /* The key can still be used in this tab. */ }
        // The page copy goes once it is in the manager; 'async' moves it once read.
        if (privateKeyStorage || isPda) {
            try { localStorage.removeItem(API_KEY_KEY); } catch (e) { /* Storage may be blocked. */ }
        }
        if (validApiKey(key)) return key;
        return validApiKey(pdaApiKey) ? pdaApiKey : null;
    }

    // The chips read "Add API key" until this is done, then a scan puts the key to work.
    async function loadApiKeyFromAsyncStorage() {
        if (!asyncKeyStorage) return;
        try {
            const saved = await GM.getValue(API_KEY_KEY, null);
            if (validApiKey(saved)) {
                if (!apiKeyChosen) {
                    apiKey = saved;
                    scheduleScan();
                }
            } else if (validApiKey(apiKey) && !apiKeyChosen) {
                await GM.setValue(API_KEY_KEY, apiKey);
                localStorage.removeItem(API_KEY_KEY);
            }
        } catch (e) { /* The key loadApiKey found still works in this tab. */ }
    }

    function keyStorageWords() {
        if (privateKeyStorage || asyncKeyStorage) return 'It is saved in private script storage.';
        if (pageKeyStorage) return 'It is saved in this browser.';
        return 'It is kept only in this tab.';
    }

    function promptForApiKey() {
        // The saved key is never put in the prompt: a browser prompt shows its contents in plain
        // text, so anyone looking at the screen reads the key. Blank keeps the saved one.
        const keyIsSet = hasApiKey();
        const entered = prompt('Please enter a LIMITED Api Key. It is used to read your ' +
            'faction armoury and organized crimes. The key is only sent to api.torn.com. ' +
            keyStorageWords() +
            (keyIsSet ? '\n\nLeave this blank to keep your key, or type REMOVE to forget it.' : ''), '');
        if (entered == null) return false;
        const trimmed = entered.trim();
        if (keyIsSet && trimmed.toUpperCase() === 'REMOVE') {
            forgetApiKey();
            scheduleScan();
            return false;
        }
        if (keyIsSet && trimmed === '') return false;
        if (!validApiKey(trimmed)) {
            console.error(`${LOG_PREFIX} That is not a Torn API key.`);
            apiNote = 'That key is not 16 characters long.';
            return false;
        }
        apiKey = trimmed;
        apiKeyChosen = true;
        apiNote = null;
        apiRetryAt = 0;
        try {
            if (privateKeyStorage) GM_setValue(API_KEY_KEY, trimmed);
            else if (asyncKeyStorage) Promise.resolve(GM.setValue(API_KEY_KEY, trimmed)).catch(function(){});
            else if (pageKeyStorage) localStorage.setItem(API_KEY_KEY, trimmed);
        } catch (e) { /* The key stays available in memory for this tab. */ }
        return true;
    }

    function forgetApiKey() {
        apiKey = null;
        apiKeyChosen = true;
        try { if (privateKeyStorage) GM_deleteValue(API_KEY_KEY); } catch (e) { /* Storage may be blocked. */ }
        try {
            if (asyncKeyStorage) {
                Promise.resolve(typeof GM.deleteValue === 'function' ? GM.deleteValue(API_KEY_KEY) : GM.setValue(API_KEY_KEY, '')).catch(function(){});
            }
        } catch (e) { /* Storage may be blocked. */ }
        try {
            localStorage.removeItem(API_KEY_KEY);
        } catch (e) { /* ignore */ }
    }

    function getLastSync() {
        const at = Number(readStored(API_SYNC_KEY));
        return Number.isFinite(at) ? at : 0;
    }

    function setLastSync(at) {
        try {
            localStorage.setItem(API_SYNC_KEY, String(at));
        } catch (e) { /* ignore quota errors */ }
    }

    function inventoryUrl(category, offset, force) {
        const params = new URLSearchParams({
            cat: category,
            limit: String(API_PAGE_SIZE),
            offset: String(offset),
            comment: 'ArmouryLoanButton'
        });
        // A sync the player asked for by hand says so, which is the documented way to
        // ask past Torn's hour-old copy of the answer.
        if (force) params.set('timestamp', String(Math.floor(Date.now() / 1000)));
        return API_URL + '?' + params.toString();
    }

    // Torn answers a refused call with 200 and an error body, so the status code on its
    // own never says whether a page actually arrived.
    function apiError(payload) {
        const error = payload?.error;
        if (error == null) return null;
        // Only a key Torn calls wrong is thrown away. A key disabled for inactivity, or
        // one refused while the API is down, works again later and should be kept.
        if (error.code === 2) {
            forgetApiKey();
            return 'Torn did not accept that API key.';
        }
        if (error.code === 16) return 'That key cannot read the faction armoury.';
        if (error.code === 5) return 'Torn is rate limiting. Try again in a minute.';
        return typeof error.error === 'string' && error.error !== ''
            ? 'Torn said: ' + error.error
            : 'Torn turned the armoury read down.';
    }

    async function fetchApiPayload(url, requestedKey = apiKey) {
        if (!requestedKey || requestedKey !== apiKey) throw new Error('The API key changed during the read.');
        const response = await fetch(url, { headers: { Authorization: 'ApiKey ' + requestedKey } });
        const payload = await response.json();
        if (requestedKey !== apiKey) throw new Error('The API key changed during the read.');
        const failure = apiError(payload);
        if (failure) {
            // PDA's own key may be too weak for the faction armoury. Setting it aside for this
            // page turns the chips back to "Add API key", so a stronger one can still be typed.
            if (payload.error.code === 16 && requestedKey === pdaApiKey) apiKey = null;
            throw new Error(failure);
        }
        if (!response.ok) throw new Error('The Torn API returned HTTP ' + response.status + '.');
        return payload;
    }

    // One item arrives as several entries: the copies nobody has taken, and one more for
    // each copy out on loan. They are folded back into the single record the rest of the
    // script reads - these uids can be lent, these people are holding the others.
    //
    // Torn only names copies for weapons and armour. Everything that stacks - medical,
    // drugs, tools, materials - is counted and never named, so those records carry a
    // number and no uid at all. They are stored anyway: the count is worth having, and
    // so is knowing which category the item lives in.
    function foldInventory(entries) {
        const folded = {};
        for (const entry of entries) {
            if (entry?.id == null) continue;
            const itemId = String(entry.id);
            let item = folded[itemId];
            if (item == null) {
                item = folded[itemId] = {
                    name: '', type: '', armoryIds: [], holders: [], free: 0
                };
            }
            if (typeof entry.name === 'string' && entry.name !== '') item.name = entry.name;
            if (typeof entry.type === 'string' && entry.type !== '') item.type = entry.type;
            if (entry.loaned?.id != null) {
                const holder = String(entry.loaned.id);
                if (!item.holders.includes(holder)) item.holders.push(holder);
                continue;
            }
            for (const uid of entry.uids ?? []) {
                const id = String(uid);
                if (!item.armoryIds.includes(id)) item.armoryIds.push(id);
            }
            item.free += Number.isInteger(entry.amount) ? entry.amount : (entry.uids?.length ?? 0);
        }
        return folded;
    }

    // `snapshotAt` is when Torn took the answer, not when it arrived: the selection is
    // served from an hour-old cache, so an answer can easily describe an armoury older
    // than the one the player was looking at a minute ago. Anything this script watched
    // happen after that - a row on the armoury page, a loan it sent itself - is the
    // better record and is left alone until Torn's own copy catches up.
    function storeInventory(folded, snapshotAt, category, complete) {
        const store = getStoredItems();
        const categories = getCategoryMemory();
        let categoriesChanged = false;
        if (complete) {
            for (const [itemId, current] of Object.entries(store)) {
                if (categories[itemId] === category && !folded[itemId]) {
                    folded[itemId] = { name: current.name, type: current.type, free: 0, armoryIds: [], holders: [] };
                }
            }
        }
        let changed = false;
        for (const itemId of Object.keys(folded)) {
            const current = store[itemId];
            const fresh = folded[itemId];
            // Where an item lives is the one thing about it that cannot go stale, and it is
            // what keeps the next read down to a single call, so it is written down even
            // when the rest of the answer is ignored or says nothing new.
            if (categories[itemId] !== category) {
                categories[itemId] = category;
                categoriesChanged = true;
            }
            if ((current?.source === 'api' ? current.snapshotAt : current?.updated) > snapshotAt) continue;
            // A stacked item is named by the armoury page and by nothing else, so an id
            // learned there is the only one there will ever be. It is carried over for as
            // long as Torn still says copies are free.
            if (fresh.armoryIds.length === 0 && fresh.free > 0 && current?.armoryIds?.length) {
                fresh.armoryIds = current.armoryIds.slice();
            }
            if (itemsEqual(current, fresh) && current.source === 'api' && current.snapshotAt === snapshotAt) continue;
            store[itemId] = { ...fresh, source: 'api', updated: Date.now(), snapshotAt };
            changed = true;
        }
        if (changed) saveItems(store);
        if (categoriesChanged) {
            try { localStorage.setItem(ITEM_CATS_KEY, JSON.stringify(categories)); } catch (e) { /* Storage may be full. */ }
        }
    }

    async function fetchCategory(category, force, requestedKey = apiKey) {
        const items = [];
        // Torn stamps every answer with the moment its cached copy was built. Without one
        // the answer is taken at face value, which is the only thing left to do with it.
        let snapshotAt = Date.now();
        let complete = false;
        for (let page = 0; page < API_MAX_PAGES; page++) {
            const payload = await fetchApiPayload(inventoryUrl(category, page * API_PAGE_SIZE, force), requestedKey);
            if (Number.isFinite(payload?.inventory_timestamp)) {
                snapshotAt = payload.inventory_timestamp * 1000;
            }
            const batch = payload?.inventory;
            if (!Array.isArray(batch)) throw new Error('The API did not return faction inventory.');
            items.push(...batch);
            if (batch.length < API_PAGE_SIZE) {
                complete = true;
                break;
            }
            await delay(API_GAP_MS);
        }
        return { items, snapshotAt, complete };
    }

    // The items the chips on screen are waiting on. Kept by the crimes scan so a read
    // can ask for the categories those items live in rather than all nine: a role that
    // needs Ipecac Syrup has no business asking Torn about the faction's weapons.
    const wantedItems = new Set();

    // Which category each item was found in, kept apart from the items themselves. The
    // armoury page rewrites an item's record from the rows it can see, and this has to
    // outlive that. An empty string is the other thing worth remembering: a sweep went
    // through every category without finding the item, so the faction holds none.
    function getCategoryMemory() {
        try {
            const parsed = JSON.parse(localStorage.getItem(ITEM_CATS_KEY));
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function rememberCategory(itemId, category) {
        const memory = getCategoryMemory();
        if (memory[itemId] === category) return;
        if (category == null) {
            if (!(itemId in memory)) return;
            delete memory[itemId];
        } else {
            memory[itemId] = category;
        }
        try {
            localStorage.setItem(ITEM_CATS_KEY, JSON.stringify(memory));
        } catch (e) { /* ignore quota errors */ }
    }

    function categoryOf(itemId) {
        const cat = getCategoryMemory()[itemId];
        return API_CATEGORIES.includes(cat) ? cat : null;
    }

    // A sweep has already looked everywhere for this one and come back empty.
    function knownAbsent(itemId) {
        return getCategoryMemory()[itemId] === '';
    }

    // What a read should ask Torn for, given the items it is meant to answer for. One
    // item nobody has ever placed forces the sweep; everything else is a short list of
    // the categories those items live in.
    function planRead(wanted) {
        const categories = [];
        for (const itemId of wanted) {
            if (knownAbsent(itemId)) continue;
            const cat = categoryOf(itemId);
            if (cat == null) return { categories: API_CATEGORIES, sweeping: true };
            if (!categories.includes(cat)) categories.push(cat);
        }
        // Nothing on screen to go by - the first run, or a refresh asked for by hand.
        if (wanted.size === 0) return { categories: API_CATEGORIES, sweeping: true };
        return { categories: categories, sweeping: false };
    }

    function everyItemFound(wanted) {
        for (const itemId of wanted) {
            if (categoryOf(itemId) == null && !knownAbsent(itemId)) return false;
        }
        return wanted.size > 0;
    }

    // Never throws: every caller only wants the cache as fresh as it can be, and a
    // failure belongs on the chips rather than thrown at a page Torn is still drawing.
    //
    // `only` is the item a player clicked for. A click is about one role's item, so the
    // read is too: it stops at the category that item turns up in instead of carrying on
    // through the other eight on behalf of every chip on the page.
    async function syncArmoury(force, only) {
        if (apiSyncing) return;
        if (!hasApiKey()) {
            apiNote = null;
            return;
        }
        const now = Date.now();
        if (!force && (now < apiRetryAt || now - getLastSync() < API_SYNC_TTL_MS)) return;
        const wanted = only != null ? new Set([only]) : new Set(wantedItems);
        // Asked for by hand, so whatever an earlier sweep concluded about these is worth
        // re-testing - the faction may have been given one since.
        if (force) {
            for (const itemId of wanted) {
                if (knownAbsent(itemId)) rememberCategory(itemId, null);
            }
        }
        const plan = planRead(wanted);
        if (plan.categories.length === 0) return;
        const requestedKey = apiKey;
        apiSyncing = true;
        scheduleScan();
        try {
            const read = [];
            let stoppedEarly = false;
            let allComplete = true;
            // Stored a category at a time rather than all of them at the end: an item never
            // spans two categories, so folding them separately loses nothing, chips light
            // up as their own category lands instead of waiting on the rest, and a read
            // that fails half way keeps what already arrived.
            for (const category of plan.categories) {
                const answer = await fetchCategory(category, force, requestedKey);
                storeInventory(foldInventory(answer.items), answer.snapshotAt, category, answer.complete);
                if (!answer.complete) allComplete = false;
                read.push(category);
                scheduleScan();
                // A sweep is only running because something had not been found yet. Once
                // everything it was asked about has been, the rest of it would read
                // categories no chip is waiting on.
                if (plan.sweeping && everyItemFound(wanted)) {
                    stoppedEarly = true;
                    break;
                }
                await delay(API_GAP_MS);
            }
            // A sweep that ran to the end has been everywhere there is to look, so an item
            // still missing is one the faction does not hold. Saying so keeps the next read
            // from sweeping all nine categories again for the same answer.
            if (plan.sweeping && !stoppedEarly && allComplete) {
                for (const itemId of wanted) {
                    if (categoryOf(itemId) == null) rememberCategory(itemId, '');
                }
            }
            setLastSync(Date.now());
            apiRetryAt = 0;
            apiNote = null;
            console.log(`${LOG_PREFIX} Armoury read from the API:`, read.join(', '));
        } catch (error) {
            apiNote = String(error?.message || 'The armoury read did not get through.');
            apiRetryAt = Date.now() + API_RETRY_MS;
            console.warn(`${LOG_PREFIX} Armoury API read failed:`, error);
        } finally {
            apiSyncing = false;
            scheduleScan();
        }
    }

    // What a chip for an item the script has never seen should say, and what clicking it
    // should be expected to do.
    function armouryHint() {
        if (apiSyncing) return 'Reading armoury';
        if (!hasApiKey()) return 'Add API key';
        if (apiNote != null) return apiNote;
        return 'Not seen yet';
    }

    function armouryHintTitle() {
        if (apiSyncing) return 'Reading the armoury from Torn now.';
        if (!hasApiKey()) {
            return 'Click to add a limited API key, and the armoury is read without opening it. ' +
                'Skip the key and the armoury tab is opened instead.';
        }
        if (apiNote != null) return apiNote + ' Click to try again.';
        return 'Click to read the armoury from Torn.';
    }

    // The click a cold chip carries: fetch what is loanable, asking for a key first if
    // there is none, and falling back to the armoury tab when the player has no key to
    // give.
    function refreshArmoury(state) {
        // An item Torn counts but will not name is one the armoury page has to be opened
        // on once; reading it again over the API would return the same nameless count.
        if (state?.entry != null) {
            openArmourySection(categoryOf(state.itemId));
            return;
        }
        if (!hasApiKey() && !promptForApiKey()) {
            openArmoury();
            return;
        }
        syncArmoury(true, state?.itemId ?? null);
    }

    // --- current user ----------------------------------------------------------

    function deepFindUser(node, depth) {
        if (!node || typeof node !== 'object' || depth > 4) return null;
        const idKey = USER_ID_KEYS.find((key) => node[key] != null && /^\d+$/.test(String(node[key])));
        const nameKey = USER_NAME_KEYS.find((key) => typeof node[key] === 'string' && node[key].trim() !== '');
        if (idKey && nameKey) return { id: String(node[idKey]), name: node[nameKey].trim() };
        for (const key of Object.keys(node)) {
            if (node[key] && typeof node[key] === 'object') {
                const found = deepFindUser(node[key], depth + 1);
                if (found) return found;
            }
        }
        return null;
    }

    function findUserInJsonScripts() {
        const scripts = document.querySelectorAll('#websocketConnectionData');
        for (const script of scripts) {
            try {
                const found = deepFindUser(JSON.parse(script.textContent), 0);
                if (found) return found;
            } catch (e) { /* not JSON, skip */ }
        }
        return null;
    }

    function findUserInHeader() {
        for (const rootSelector of ['#header-root', '#sidebarroot', '#sidebar']) {
            const link = document.querySelector(`${rootSelector} a[href*="profiles.php?XID="]`);
            if (!link) continue;
            const id = link.href.match(/XID=(\d+)/)?.[1];
            const name = link.textContent.trim();
            if (id && /^[\w-]{1,25}$/.test(name)) return { id, name };
        }
        return null;
    }

    function getUser() {
        return findUserInJsonScripts() ?? findUserInHeader();
    }

    // --- organized crimes page -------------------------------------------------

    // Every occupied role whose job needs an item carries a chip saying which item, how
    // many are free and whether the member already has one. Torn already prints the
    // member's name and links their profile inside the slot, so the crimes tab is where
    // the script learns who should get what; it writes that down for the armoury tab,
    // which is the only place a loan is sent from (see "the armoury tab" below).

    const HELD_KEY = 'silmaril-armoury-loan-held';
    // A role the crimes tab has not shown for this long has probably moved on, and is
    // left off the armoury list rather than offered on stale information.
    const CREW_TTL_MS = 24 * 60 * 60 * 1000;
    // How long a chip click keeps its role at the top of the armoury list.
    const FOCUS_TTL_MS = 10 * 60 * 1000;
    // A locally recorded loan only has to survive until the armoury is next scanned,
    // which is where the authoritative list of who is holding what comes from.
    const HELD_TTL_MS = 12 * 60 * 60 * 1000;
    // Torn words the refusal differently depending on which permission is missing, so
    // the match is deliberately loose. A false positive costs one line of explanation;
    // missing it costs the user forty identical failures.
    const DENIAL_MARKERS = [
        'permission', 'not allowed', 'cannot loan', 'can not loan',
        'do not have access', 'access to the armoury', 'not have access'
    ];
    // Torn words the requirement two ways: a role somebody holds says "Used item", an
    // empty one says "Required item". Only matching the first is why this used to see
    // nothing but your own role.
    const ITEM_MARKERS = ['used item', 'required item'];
    // Torn puts a small badge on the item in the requirement tooltip and dims it when
    // the person in the role has not got the item. That badge is the only thing on the
    // page that answers "do they already have one", so it decides whether a chip offers
    // a loan at all. The class is hashed per build; the "dim" prefix is the stable part.
    const ABSENT_BADGE = /(?:^|\s)dim___/;
    const POSSESSION_KEY = 'silmaril-armoury-loan-has';
    const POSSESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
    // The crimes page asks its own server for the list it renders, and that answer
    // carries every role's required item and whether the person in the role already has
    // one. That traffic is read as it arrives and nothing is ever requested on its own
    // account, so this costs the page no extra call and Torn sees no request it was not
    // already going to serve.
    const CRIME_LIST_MARKERS = ['sid=organizedcrimesdata', 'step=crimelist'];
    // A role that needs no item is recorded as such, so "we have not looked yet" and
    // "there is nothing to loan here" stop looking the same, and the count above each
    // crime can be honest about how many roles are in play.
    const NO_ITEM = 'none';

    const ICON_CHECK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
        'stroke-width="2" aria-hidden="true"><path d="M3.2 8.4 6.5 11.7 12.8 5.2" stroke-linecap="round" ' +
        'stroke-linejoin="round"></path></svg>';
    const ICON_SPIN = '<svg class="silmaril-spin" width="16" height="16" viewBox="0 0 16 16" fill="none" ' +
        'stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 2a6 6 0 1 1-4.2 1.8" ' +
        'stroke-linecap="round"></path></svg>';
    const ICON_ALERT = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
        'stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6.2"></circle>' +
        '<path d="M8 4.8v4M8 11.1v.1" stroke-linecap="round"></path></svg>';
    const ICON_BOX = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
        'stroke-width="1.4" aria-hidden="true"><path d="M2.4 5.6 8 2.6l5.6 3v5L8 13.6l-5.6-3z" ' +
        'stroke-linejoin="round"></path><path d="M2.4 5.6 8 8.6l5.6-3M8 8.6v5"></path></svg>';
    const ICON_LOCK = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
        'stroke-width="1.4" aria-hidden="true"><path d="M4.4 7.2V4.6a3.6 3.6 0 0 1 7.2 0v2.6" ' +
        'stroke-linecap="round"></path><rect x="3" y="7.2" width="10" height="6.6" rx="1.2"></rect></svg>';
    const ICON_RETRY = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" ' +
        'stroke-width="1.8" aria-hidden="true"><path d="M13.4 8a5.4 5.4 0 1 1-1.6-3.8" stroke-linecap="round">' +
        '</path><path d="M13.6 2.2v3.4h-3.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

    // Set once Torn refuses a loan for want of permission: one refusal is enough to know
    // that every other chip on the page would fail the same way.
    let loansDenied = false;
    // Slot key -> the message from its last failed loan. Held here rather than in the
    // DOM so it survives Torn re-rendering the crimes list underneath us.
    const slotFailures = new Map();

    function delay(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    function extractItemId(img) {
        for (const attr of ['src', 'srcset']) {
            const id = img.getAttribute(attr)?.match(/(?:^|\/)images\/items\/(\d+)\//)?.[1];
            if (id) return id;
        }
        return null;
    }

    // Falls back to resolving the item by the name written after the marker, matched
    // against the cached armoury item names.
    function findItemIdByName(blockText) {
        const captured = blockText?.match(/(?:used|required) item:?\s*(.{1,60})/i)?.[1].trim().toLowerCase();
        if (!captured) return null;
        let best = null;
        for (const [itemId, entry] of Object.entries(getStoredItems())) {
            const name = entry?.name?.trim().toLowerCase();
            if (!name || !captured.startsWith(name)) continue;
            if (!best || name.length > best.nameLength) best = { itemId, nameLength: name.length };
        }
        return best?.itemId ?? null;
    }

    function hasItemMarker(text) {
        const lower = String(text ?? '').toLowerCase();
        return ITEM_MARKERS.some(function (marker) { return lower.includes(marker); });
    }

    // Climbs from the item image to the smallest ancestor containing the requirement
    // text; OC class names are hashed and the text may be split across word-level
    // spans, so the ancestors' combined textContent is the only stable marker. The size
    // cap keeps it from latching onto huge containers that merely happen to contain the
    // text somewhere far away.
    function findItemBlock(img) {
        let el = img.parentElement;
        for (let depth = 0; el && el !== document.body && depth < 8; depth++) {
            const text = el.textContent ?? '';
            if (text.length > 600) return null;
            if (hasItemMarker(text)) return el;
            el = el.parentElement;
        }
        return null;
    }

    function itemIdIn(block) {
        for (const img of block.querySelectorAll('img[src*="images/items/"], img[srcset*="images/items/"]')) {
            const id = extractItemId(img);
            if (id != null) return id;
        }
        return findItemIdByName(block.textContent);
    }

    // Torn keeps one cached tooltip node per slot and leaves every one of them in the
    // document once hovered, all of them reporting zero opacity. Neither presence nor
    // paint says which role is being described - but the header it marks as open names
    // its own tooltip by id, which is exact.
    function tooltipForHeader(header) {
        const id = header.getAttribute('aria-describedby');
        if (id == null || id === '') return null;
        const tip = document.getElementById(id);
        return tip != null && hasItemMarker(tip.textContent) ? tip : null;
    }

    // The slot wrapper holds both the header (role name, success chance) and the body
    // (member name, View Profile, Leave Role). Class names are hashed per build, so the
    // stable fragments of them are all there is to match on. Bails out if climbing ever
    // passes a single slot into a container holding several, rather than risk anchoring
    // to the wrong role.
    function findSlotWrapper(el) {
        let node = el;
        for (let depth = 0; node && node !== document.body && depth < 10; depth++) {
            if (node.querySelectorAll('[class*="successChance___"]').length > 1) return null;
            if (node.querySelector('[class*="successChance___"]') != null &&
                node.querySelector('[class*="slotBody"], [class*="slotMenu"], [class*="badgeContainer"]') != null) {
                return node;
            }
            node = node.parentElement;
        }
        return null;
    }

    function findAllSlotWrappers() {
        const wrappers = [];
        const seen = new Set();
        document.querySelectorAll('[class*="successChance___"]').forEach(function (el) {
            const wrapper = findSlotWrapper(el);
            if (wrapper != null && !seen.has(wrapper)) {
                seen.add(wrapper);
                wrappers.push(wrapper);
            }
        });
        return wrappers;
    }

    // A player with the "Honor" nameplate style turned on has their name replaced, here
    // and everywhere else on the site, by a badge: an image plus this text pair - a
    // decorative glyph-per-letter span carrying no text of its own, and a plain span
    // next to it holding the actual name. Without that style the name is plain text in
    // its own element instead. Both are tried because either can be what is on screen.
    function readSlotName(wrapper) {
        const honorName = wrapper.querySelector('.honor-text-wrap .honor-text:not(.honor-text-svg)')
            ?.textContent.trim();
        if (honorName) return honorName;
        return wrapper.querySelector('[class*="textName"]')?.textContent.trim() ?? '';
    }

    // Identifies a slot across scans. The OC id pins it to one crime; the scenario name
    // and role pin it to the requirement itself, which is what actually decides the
    // item - so hovering one "Picklock #1" lights up that role in every other copy of
    // the same scenario on the page.
    function readSlot(wrapper) {
        const role = wrapper.querySelector('[class*="title___"]')?.textContent.trim() ?? '';
        if (role === '') return null;
        const crime = wrapper.closest('[data-oc-id]');
        const ocId = crime?.getAttribute('data-oc-id') ?? 'oc?';
        const scenario = crime?.querySelector('[class*="panelTitle"]')?.textContent.trim() ?? '';
        const id = wrapper.querySelector('a[href*="profiles.php?XID="]')
            ?.getAttribute('href').match(/XID=(\d+)/)?.[1] ?? null;
        const name = readSlotName(wrapper);
        return {
            wrapper: wrapper,
            crime: crime,
            ocId: ocId,
            scenario: scenario,
            role: role,
            occupant: (id != null && name !== '') ? { id: id, name: name } : null,
            ocKey: ocId + '::' + role,
            scenarioKey: scenario !== '' ? 'sc::' + scenario + '::' + role : null
        };
    }

    function getSlotItemCache() {
        try {
            const parsed = JSON.parse(localStorage.getItem(SLOT_ITEMS_KEY));
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function saveSlotItemCache(cache) {
        try {
            localStorage.setItem(SLOT_ITEMS_KEY, JSON.stringify(cache));
        } catch (e) { /* ignore quota errors */ }
    }

    function getSlotItemId(slot, cache) {
        const own = cache[slot.ocKey];
        if (own === NO_ITEM) return NO_ITEM;
        return own ?? (slot.scenarioKey != null ? cache[slot.scenarioKey] : null) ?? null;
    }

    // The scenario key is the valuable half: the item belongs to the role in that
    // scenario, not to this particular crime, so learning it once teaches every other
    // copy on the page - including the roles Torn has stopped describing because their
    // planning is finished.
    function rememberSlotItem(cache, slot, itemId) {
        if (slot == null || itemId == null) return false;
        let changed = false;
        for (const key of [slot.ocKey, slot.scenarioKey]) {
            if (key != null && cache[key] !== itemId) {
                cache[key] = itemId;
                changed = true;
            }
        }
        return changed;
    }

    function discoverSlotItems(cache) {
        let changed = false;

        // When the requirement is rendered inside the slot itself, the role it belongs
        // to can be read off the DOM with certainty.
        const imgs = document.querySelectorAll('img[src*="images/items/"], img[srcset*="images/items/"]');
        for (const img of imgs) {
            if (img.closest('.img-wrap[data-armoryid], .silmaril-chip, .silmaril-panel, ' +
                '#chatRoot, [class^="chat-box"]')) continue;
            const block = findItemBlock(img);
            if (block == null) continue;
            const wrapper = findSlotWrapper(block);
            if (wrapper == null) continue;
            changed = rememberSlotItem(cache, readSlot(wrapper), extractItemId(img) ?? itemIdIn(block)) || changed;
        }

        // Otherwise Torn renders it as a tooltip outside the slot's own subtree, and the
        // link back to the role runs through the open header's aria-describedby.
        const header = document.querySelector('[data-is-tooltip-opened="true"]');
        const tip = header != null ? tooltipForHeader(header) : null;
        if (tip != null) {
            const wrapper = findSlotWrapper(header);
            if (wrapper != null) {
                const slot = readSlot(wrapper);
                changed = rememberSlotItem(cache, slot, itemIdIn(tip)) || changed;
                const badge = tip.querySelector('[class*="requirementIcon___"]');
                if (slot != null && badge != null) {
                    rememberPossession(slot, !ABSENT_BADGE.test((badge.className || '').toString()));
                }
            }
        }

        if (changed) saveSlotItemCache(cache);
    }

    // --- Torn's own crime list ---------------------------------------------------

    function isCrimeListUrl(url) {
        if (typeof url !== 'string') return false;
        const lower = url.toLowerCase();
        return CRIME_LIST_MARKERS.every(function (marker) { return lower.includes(marker); });
    }

    // Reads one crime list answer into the same two caches the tooltips feed, so the
    // rest of the script neither knows nor cares which of them supplied an answer.
    function ingestCrimeList(payload) {
        if (payload == null || payload.success !== true || !Array.isArray(payload.data)) return false;
        const cache = getSlotItemCache();
        let changed = false;
        for (const crime of payload.data) {
            const ocId = crime?.ID;
            const scenario = crime?.scenario?.name;
            if (ocId == null) continue;
            for (const slot of crime.playerSlots ?? []) {
                const role = slot?.name;
                if (role == null) continue;
                const player = slot.player;
                const known = {
                    ocKey: ocId + '::' + role,
                    scenarioKey: scenario ? 'sc::' + scenario + '::' + role : null,
                    occupant: player?.ID != null
                        ? { id: String(player.ID), name: String(player.name ?? '') }
                        : null
                };
                const requirement = slot.requirement;
                if (requirement?.id != null) {
                    changed = rememberSlotItem(cache, known, String(requirement.id)) || changed;
                    // doesExist is Torn's own answer to "has the person in this role got
                    // one", the same thing the tooltip badge shows.
                    if (typeof requirement.doesExist === 'boolean') {
                        rememberPossession(known, requirement.doesExist);
                    }
                } else if (cache[known.ocKey] == null) {
                    // Only ever against this crime: a role needing nothing here says
                    // nothing about the same role in another copy of the scenario.
                    cache[known.ocKey] = NO_ITEM;
                    changed = true;
                }
            }
        }
        if (changed) saveSlotItemCache(cache);
        return changed;
    }

    function handleCrimeListText(text) {
        try {
            if (ingestCrimeList(JSON.parse(text))) scheduleScan();
        } catch (e) { /* not the JSON we are after */ }
    }

    // Torn drives this page with both fetch and XHR depending on the route, so both are
    // wrapped. Each wrapper hands the call straight on and only ever reads a copy of
    // the answer, so nothing here can change what the page itself receives.
    // Which window Torn's own code runs in. Asking for a grant puts this script in the
    // manager's sandbox, where `window` is the sandbox's own: replacing its fetch changes
    // nothing the page will ever call, and unsafeWindow is the way back to the page.
    // Without a sandbox - Torn PDA, or a manager that injects straight into the page -
    // there is no unsafeWindow and `window` already is the page.
    const pageWindow = (function () {
        try {
            if (typeof unsafeWindow !== 'undefined' && unsafeWindow != null) return unsafeWindow;
        } catch (e) { /* not a name this host defines */ }
        return window;
    })();

    function listenForCrimeList() {
        try {
            const nativeFetch = pageWindow.fetch;
            if (typeof nativeFetch === 'function') {
                pageWindow.fetch = function (input, init) {
                    const url = typeof input === 'string' ? input : input?.url;
                    const result = nativeFetch.apply(this, arguments);
                    if (isCrimeListUrl(url)) {
                        result.then(function (response) {
                            response.clone().text().then(handleCrimeListText).catch(function () {});
                        }).catch(function () {});
                    }
                    return result;
                };
                // Firefox will not let a sandboxed function be planted on the page's own
                // window, and says so by quietly leaving the old one in place. Worth a
                // line in the log, because it is the difference between the page telling
                // us what each role needs and Torn having to be asked.
                if (pageWindow.fetch === nativeFetch) {
                    console.warn(LOG_PREFIX + ' The page kept its own fetch; roles will be read from the API instead.');
                }
            }
        } catch (e) {
            console.warn(LOG_PREFIX + ' Could not watch fetch:', e);
        }

        try {
            const xhr = pageWindow.XMLHttpRequest;
            const open = xhr.prototype.open;
            const send = xhr.prototype.send;
            xhr.prototype.open = function (method, url) {
                this.silmarilCrimeList = isCrimeListUrl(url);
                return open.apply(this, arguments);
            };
            xhr.prototype.send = function () {
                if (this.silmarilCrimeList === true) {
                    this.addEventListener('load', function () {
                        handleCrimeListText(this.responseText);
                    });
                }
                return send.apply(this, arguments);
            };
        } catch (e) {
            console.warn(LOG_PREFIX + ' Could not watch XHR:', e);
        }
    }


    // --- the crimes list over the API --------------------------------------------
    // Which item a role needs can be learned by listening to the answer Torn's own page
    // already asks for. That listening is done by replacing window.fetch, which only
    // works where the script shares a window with the page. Several script managers -
    // Violentmonkey among them, and it is the usual one on Android - can put a script in
    // a world of its own, where the fetch it replaces is not the one Torn uses. Nothing
    // arrives, and the only other source is a tooltip, which needs a hover a phone has
    // not got. The result is a crimes page with no chips at all.
    //
    // So where there is a key, the question goes to Torn directly and the listening is
    // what stands in reserve. Asking outright works in every browser and every script
    // manager, needs no hover, and answers before Torn's own page has got round to it -
    // and it keeps answering, so a slot filled or an item bought while somebody sits on
    // the planning screen is noticed rather than waited out. The listener stays where it
    // is: it costs nothing, it covers the seconds before the first answer lands, and it
    // is the whole of the story for anyone who has set no key.
    //
    // Both land in the same two caches, so nothing downstream knows which answered.

    let crimesReading = false;
    let crimesNextAt = 0;
    // Set by the crimes scan: whether there are occupied roles at all, and whether any of
    // them is still unexplained.
    let slotsOnScreen = false;
    let slotsAwaitingItems = false;

    function crimesUrl() {
        return CRIMES_URL + '?' + new URLSearchParams({
            // Recruiting and planning together: the only crimes a loan can still help.
            cat: 'available',
            limit: String(CRIMES_PAGE_SIZE),
            comment: 'ArmouryLoanButton'
        }).toString();
    }

    // The names a role might be going by in the page. Torn labels a slot in more than one
    // way and has changed which it renders, so every candidate is written down; a name the
    // page never uses is a cache key nothing ever reads.
    //
    // The bare position is the ambiguous one - a crime with two Muscles has two slots
    // answering to it - so it is only used where it names one slot in that crime.
    function slotRoleNames(slot, positionCounts) {
        const names = [];
        const label = slot?.position_info?.label;
        if (typeof label === 'string' && label.trim() !== '') names.push(label.trim());
        const position = typeof slot?.position === 'string' ? slot.position.trim() : '';
        const number = slot?.position_info?.number;
        if (position !== '' && Number.isInteger(number) && number > 0) {
            names.push(position + ' #' + number);
        }
        if (position !== '' && positionCounts[position] === 1) names.push(position);
        return names.filter(function (name, i) { return names.indexOf(name) === i; });
    }

    function countPositions(slots) {
        const counts = {};
        for (const slot of slots) {
            const position = typeof slot?.position === 'string' ? slot.position.trim() : '';
            if (position !== '') counts[position] = (counts[position] ?? 0) + 1;
        }
        return counts;
    }

    // Deliberately shaped like the listener's own ingest, and writing the same keys, so
    // the two can disagree about nothing.
    function ingestApiCrimes(crimes) {
        const cache = getSlotItemCache();
        let changed = false;
        for (const crime of crimes) {
            const ocId = crime?.id;
            if (ocId == null) continue;
            const scenario = typeof crime.name === 'string' ? crime.name.trim() : '';
            const slots = Array.isArray(crime.slots) ? crime.slots : [];
            const counts = countPositions(slots);
            for (const slot of slots) {
                const requirement = slot?.item_requirement;
                for (const role of slotRoleNames(slot, counts)) {
                    const known = {
                        ocKey: ocId + '::' + role,
                        scenarioKey: scenario !== '' ? 'sc::' + scenario + '::' + role : null,
                        occupant: slot.user?.id != null ? { id: String(slot.user.id), name: '' } : null
                    };
                    if (requirement?.id != null) {
                        changed = rememberSlotItem(cache, known, String(requirement.id)) || changed;
                        // Torn's own answer to "has the person in this role got one", the
                        // same thing the tooltip badge shows.
                        if (typeof requirement.is_available === 'boolean' && known.occupant != null) {
                            rememberPossession(known, requirement.is_available);
                        }
                    } else if (cache[known.ocKey] == null) {
                        // Only ever against this crime: a role needing nothing here says
                        // nothing about the same role in another copy of the scenario.
                        cache[known.ocKey] = NO_ITEM;
                        changed = true;
                    }
                }
            }
        }
        if (changed) saveSlotItemCache(cache);
        return changed;
    }

    // Never throws, for the same reason the armoury read does not.
    async function syncCrimes(force) {
        if (crimesReading || !hasApiKey()) return;
        if (!force && Date.now() < crimesNextAt) return;
        crimesReading = true;
        // A read that leaves a role as unexplained as it found it is one Torn cannot
        // answer - a crime it does not count as available, or a role name this cannot
        // match - and repeating it every minute would never do better.
        const awaitingBefore = slotsAwaitingItems;
        try {
            const payload = await fetchApiPayload(crimesUrl());
            const crimes = Array.isArray(payload?.crimes) ? payload.crimes : [];
            const changed = ingestApiCrimes(crimes);
            // A full page lists every crime still recruiting or planning, so a crime
            // missing from it has started or finished.
            if (pruneCrew(crimes, crimes.length < CRIMES_PAGE_SIZE)) scheduleScan();
            crimesNextAt = Date.now() + (awaitingBefore && !changed ? CRIMES_IDLE_MS : CRIMES_TTL_MS);
            console.log(`${LOG_PREFIX} Crimes read from the API:`, crimes.length,
                'crime(s),', changed ? 'roles learned' : 'nothing new');
            if (changed) scheduleScan();
        } catch (error) {
            crimesNextAt = Date.now() + API_RETRY_MS;
            console.warn(`${LOG_PREFIX} Crimes API read failed:`, error);
        } finally {
            crimesReading = false;
        }
    }

    // --- who is already holding one --------------------------------------------

    function getHeld() {
        try {
            const parsed = JSON.parse(localStorage.getItem(HELD_KEY));
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function markHeld(itemId, userId) {
        const held = getHeld();
        held[itemId + ':' + userId] = Date.now();
        for (const key of Object.keys(held)) {
            if (Date.now() - held[key] > HELD_TTL_MS) delete held[key];
        }
        try {
            localStorage.setItem(HELD_KEY, JSON.stringify(held));
        } catch (e) { /* ignore quota errors */ }
    }

    // The armoury is the authority on who is holding what; a loan this script sent is
    // only remembered until the armoury has been looked at again.
    function isHeld(itemId, userId, entry, held) {
        if (entry?.holders?.includes(userId)) return true;
        const at = held[itemId + ':' + userId];
        return at != null && Date.now() - at < HELD_TTL_MS;
    }

    // Possession is per person in per role: it is keyed by the occupant as well as the
    // slot, so a role changing hands never inherits the last holder's answer.
    function possessionKey(slot) {
        return slot.occupant != null ? slot.ocKey + '::' + slot.occupant.id : null;
    }

    function getPossessionStore() {
        try {
            const parsed = JSON.parse(localStorage.getItem(POSSESSION_KEY));
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function rememberPossession(slot, has) {
        const key = possessionKey(slot);
        if (key == null || has == null) return;
        const store = getPossessionStore();
        const current = store[key];
        if (current != null && current.has === has && Date.now() - current.at < 60000) return;
        store[key] = { has: has, at: Date.now() };
        for (const other of Object.keys(store)) {
            if (Date.now() - (store[other]?.at ?? 0) > POSSESSION_TTL_MS) delete store[other];
        }
        try {
            localStorage.setItem(POSSESSION_KEY, JSON.stringify(store));
        } catch (e) { /* ignore quota errors */ }
    }

    // true, false, or null for "the tooltip has never been opened on this role".
    function getPossession(slot, store) {
        const key = possessionKey(slot);
        if (key == null) return null;
        const entry = store[key];
        if (entry == null || Date.now() - entry.at > POSSESSION_TTL_MS) return null;
        return entry.has === true;
    }

    // --- chip state -------------------------------------------------------------

    function readLoanState() {
        return { items: getStoredItems(), held: getHeld(), possession: getPossessionStore() };
    }

    function computeState(slot, itemId, data) {
        if (slot.occupant == null) return null;
        // No cached item means either the role needs none or its tooltip has never been
        // opened. The two are indistinguishable from here, so nothing is drawn - a chip
        // on a role that needs no item would be worse than no chip at all.
        if (itemId == null || itemId === NO_ITEM) return null;
        const entry = data.items[itemId] ?? null;
        const failure = slotFailures.get(slot.ocKey);
        if (failure != null) return { kind: 'fail', itemId: itemId, entry: entry, message: failure };
        // Torn saying they have it settles the matter. Torn saying they have not outranks
        // the armoury's list of who is holding what, which can be a page-load out of date.
        const known = getPossession(slot, data.possession);
        const held = isHeld(itemId, slot.occupant.id, entry, data.held);
        if (known === true || (known == null && held)) {
            return { kind: 'out', itemId: itemId, entry: entry, onLoan: held };
        }
        if (entry == null) return { kind: 'cold', itemId: itemId, entry: null, hint: armouryHint() };
        const free = freeCount(entry);
        if (free === 0) return { kind: 'gone', itemId: itemId, entry: entry };
        // Counted, and with nothing to send. Torn's API names the copies of a weapon but
        // never those of a stacked item, so until the armoury page has been opened on one
        // there is a number here and no way to act on it.
        if ((entry.armoryIds?.length ?? 0) === 0) {
            const category = categoryOf(itemId);
            return {
                kind: 'cold', itemId: itemId, entry: entry,
                hint: free + ' free · open ' + (category != null ? sectionLabel(category) : 'armoury')
            };
        }
        return { kind: 'ready', itemId: itemId, entry: entry, free: free };
    }

    function itemName(state) {
        return state.entry?.name?.trim() || 'this item';
    }

    function chipText(state, slot, isMine) {
        const name = itemName(state);
        switch (state.kind) {
            case 'ready':
                return {
                    label: 'Loan',
                    sub: name + ' · ' + state.free + ' free',
                    title: name + ' — ' + state.free + ' free in the armoury. Click to loan it to ' +
                        (isMine ? 'yourself' : slot.occupant.name) + ' on the armoury tab.'
                };
            case 'out':
                return {
                    label: state.onLoan ? 'Loaned' : 'Has item',
                    sub: name,
                    title: (isMine ? 'You already have' : slot.occupant.name + ' already has') +
                        ' ' + name + (state.onLoan ? ' on loan from the armoury.' : '.')
                };
            case 'gone':
                return {
                    label: 'None free',
                    sub: name,
                    title: 'No ' + name + ' free right now. Open the armoury to refresh this.'
                };
            case 'cold':
                return {
                    label: 'Armoury',
                    sub: state.hint ?? 'Not seen yet',
                    title: state.entry != null
                        ? 'Torn counts ' + name + ' over the API but never names a copy to ' +
                            'loan. Click to open ' + (categoryOf(state.itemId) != null
                                ? 'the ' + sectionLabel(categoryOf(state.itemId)) + ' section of the armoury'
                                : 'the armoury') + ', and this can loan it from then on.'
                        : armouryHintTitle()
                };
            case 'fail':
                return { label: 'Failed', sub: state.message, title: state.message };
            default:
                return { label: 'Loan', sub: name, title: name };
        }
    }

    function chipLeading(state) {
        if (state.kind === 'out') return { html: ICON_CHECK };
        if (state.kind === 'fail') return { html: ICON_ALERT };
        if (state.kind === 'cold') return { html: ICON_BOX };
        return { art: state.itemId, dim: state.kind === 'gone' };
    }

    // Where the chip goes: the end of the slot wrapper, which puts it directly under the
    // member name and spanning the slot, without landing between two children React is
    // managing or disturbing the menu that is positioned against the slot body.
    function chipHome(wrapper) {
        return { parent: wrapper, before: null };
    }

    // Whether the chip needs a whole line to itself depends on which way its parent's
    // flex runs, and Torn has changed that before. Reading it beats assuming it.
    function fitWrapToRow(wrap, parent) {
        const style = getComputedStyle(parent);
        const isFlex = style.display === 'flex' || style.display === 'inline-flex';
        wrap.style.flexBasis = isFlex && !style.flexDirection.startsWith('column') ? '100%' : '';
    }

    function buildChip(slot, state, isMine) {
        const text = chipText(state, slot, isMine);
        const interactive = state.kind === 'ready' || state.kind === 'fail' || state.kind === 'cold';
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'silmaril-chip silmaril-' + state.kind + (isMine ? ' silmaril-mine' : '');
        chip.title = text.title;

        const leading = chipLeading(state);
        if (leading.art != null) {
            const art = document.createElement('img');
            art.className = 'silmaril-chip-art';
            art.src = '/images/items/' + leading.art + '/small.png';
            art.alt = '';
            if (leading.dim) art.style.opacity = '.5';
            // A missing image would otherwise leave a broken-picture glyph in a 16px box.
            art.addEventListener('error', function () { art.style.display = 'none'; });
            chip.appendChild(art);
        } else {
            const ico = document.createElement('span');
            ico.className = 'silmaril-chip-ico';
            ico.innerHTML = leading.html;
            chip.appendChild(ico);
        }

        const stack = document.createElement('span');
        stack.className = 'silmaril-chip-stack';
        const label = document.createElement('span');
        label.className = 'silmaril-chip-lbl';
        label.textContent = text.label;
        const sub = document.createElement('span');
        sub.className = 'silmaril-chip-sub';
        sub.textContent = text.sub;
        stack.appendChild(label);
        stack.appendChild(sub);
        chip.appendChild(stack);

        if (state.kind === 'ready') {
            const count = document.createElement('span');
            count.className = 'silmaril-chip-cnt';
            count.textContent = '×' + state.free;
            chip.appendChild(count);
        } else if (state.kind === 'fail') {
            const retry = document.createElement('span');
            retry.className = 'silmaril-chip-cnt';
            retry.innerHTML = ICON_RETRY;
            chip.appendChild(retry);
        }

        if (!interactive) chip.disabled = true;
        return chip;
    }

    // The same as clicking the tab itself: Torn's own link where there is one, its own
    // address for the tab where there is not.
    function openFactionTab(name) {
        const tab = document.querySelector('a[href="#faction-' + name + '"]');
        if (tab != null) {
            tab.click();
            return;
        }
        location.hash = '#/tab=' + name;
    }

    function openArmoury() {
        openFactionTab('armoury');
    }

    // The armoury page names its sections as the API names its categories, except that
    // the page spells armour the British way.
    const SECTION_NAMES = { armor: 'armour' };

    function sectionName(category) {
        return SECTION_NAMES[category] ?? category;
    }

    function sectionLabel(category) {
        const name = sectionName(category);
        return name.charAt(0).toUpperCase() + name.slice(1);
    }

    function sectionAddress(category) {
        return '#/tab=armoury&start=0&sub=' + sectionName(category);
    }

    // Opens one section of the armoury: Torn's own link to it where the armoury is
    // already drawn, its address where it is not. Either way Torn loads the section
    // itself, as if the player had clicked it.
    function openArmourySection(category) {
        if (typeof category !== 'string' || category === '') {
            openArmoury();
            return;
        }
        const pattern = new RegExp('[#&/?]sub=' + sectionName(category) + '(?:&|$)', 'i');
        const link = Array.from(document.querySelectorAll('#faction-armoury a[href*="sub="]'))
            .find(function (a) { return a.closest('.silmaril-panel') == null && pattern.test(a.getAttribute('href') ?? ''); });
        if (link != null) {
            link.click();
            return;
        }
        location.hash = sectionAddress(category);
    }

    function applyChip(slot, state, isMine) {
        const existing = slot.wrapper.querySelector('.silmaril-chip-wrap');
        if (state == null) {
            existing?.remove();
            return;
        }
        const signature = [
            state.kind, state.itemId, state.free ?? '', state.message ?? '', state.hint ?? '',
            slot.occupant.id, isMine ? 'mine' : 'theirs'
        ].join('|');
        let wrap = existing;
        if (wrap == null) {
            const home = chipHome(slot.wrapper);
            if (home == null) return;
            wrap = document.createElement('div');
            wrap.className = 'silmaril-chip-wrap';
            home.parent.insertBefore(wrap, home.before);
            fitWrapToRow(wrap, home.parent);
        } else if (wrap.dataset.silmarilSig === signature) {
            return;
        }
        wrap.dataset.silmarilSig = signature;
        wrap.textContent = '';

        const chip = buildChip(slot, state, isMine);
        chip.addEventListener('click', function (event) {
            event.preventDefault();
            event.stopPropagation();
            if (state.kind === 'cold') {
                if (state.entry != null) focusRoles([slot.ocKey]);
                refreshArmoury(state);
                return;
            }
            // The loan itself is an armoury action, and Torn's script rules keep it on the
            // armoury tab. The chip takes the player there, where this role is put first.
            if (state.kind === 'fail') slotFailures.delete(slot.ocKey);
            focusRoles([slot.ocKey]);
            openArmoury();
        });
        wrap.appendChild(chip);
    }

    // --- the armoury tab -----------------------------------------------------------
    // Torn's script rules let a script send a non-API request only from the page that
    // would send it itself, and every faction tab counts as a page of its own. A loan is
    // an armoury action, so the armoury tab is the only place one is sent from. The
    // crimes tab says what each role needs and brings the player here; this list loans
    // one item per press, with the same request Torn's own Loan button sends from here.

    // Written by the crimes tab, which is the only place that names everybody in a role.
    function getCrew() {
        try {
            const parsed = JSON.parse(localStorage.getItem(CREW_KEY));
            if (!Array.isArray(parsed)) return [];
            return parsed.filter(function (role) {
                return role != null && typeof role.ocKey === 'string' && role.itemId != null &&
                    role.occupant?.id != null && Date.now() - (role.seen ?? 0) < CREW_TTL_MS;
            });
        } catch (e) {
            return [];
        }
    }

    function saveCrew(roles) {
        try {
            localStorage.setItem(CREW_KEY, JSON.stringify(roles));
        } catch (e) { /* ignore quota errors */ }
    }

    function crewSignature(roles) {
        return JSON.stringify(roles.map(function (role) {
            return [role.ocKey, role.occupant.id, role.occupant.name, role.itemId, role.scenario, role.role];
        }));
    }

    let lastCrewWrite = 0;

    // The crimes on screen replace whatever was known about them, in the order the page
    // shows them. Crimes on another crimes sub-tab are kept until they age out, so
    // switching between Recruiting and Planning does not forget either.
    function recordCrew(ocIds, roles) {
        const now = Date.now();
        const previous = getCrew();
        const next = previous.filter(function (role) { return !ocIds.has(role.ocId); })
            .concat(roles.map(function (role) { return Object.assign({}, role, { seen: now }); }));
        // The crimes list redraws every second. Nothing new is written more often than
        // once a minute, which is enough to keep roles still on screen from ageing out.
        if (crewSignature(next) === crewSignature(previous) && now - lastCrewWrite < 60 * 1000) return;
        lastCrewWrite = now;
        saveCrew(next);
    }

    function findCrewRole(ocKey) {
        return getCrew().find(function (role) { return role.ocKey === ocKey; }) ?? null;
    }

    // The API says who holds each role but not what they are called, so all it can do
    // here is take roles off: a crime that is no longer recruiting or planning, or a role
    // that changed hands since the crimes tab last showed it.
    function pruneCrew(crimes, complete) {
        const byId = new Map();
        for (const crime of crimes) {
            if (crime?.id != null) byId.set(String(crime.id), crime);
        }
        const crew = getCrew();
        const next = crew.filter(function (role) {
            const crime = byId.get(String(role.ocId));
            if (crime == null) return !complete;
            const slots = Array.isArray(crime.slots) ? crime.slots : [];
            const counts = countPositions(slots);
            const slot = slots.find(function (candidate) {
                return slotRoleNames(candidate, counts).includes(role.role);
            });
            // A role name this cannot match proves nothing either way.
            if (slot == null) return true;
            return slot.user?.id != null && String(slot.user.id) === role.occupant.id;
        });
        if (next.length === crew.length) return false;
        saveCrew(next);
        return true;
    }

    // The roles a chip click on the crimes tab sent the player here for.
    let focus = null;

    function focusRoles(ocKeys) {
        focus = { keys: new Set(ocKeys), at: Date.now(), scrolled: false };
    }

    function focused(ocKey) {
        return focus != null && Date.now() - focus.at < FOCUS_TTL_MS && focus.keys.has(ocKey);
    }

    function isShown(el) {
        return el != null && el.getClientRects().length > 0;
    }

    // Torn names the open faction tab in the address, as #/tab=armoury. Where it does
    // not, whichever of the two tabs is on screen decides.
    function armouryTabIsActive() {
        const named = location.hash.match(/tab=([a-z]+)/i)?.[1]?.toLowerCase();
        if (named != null) return named === 'armoury' || named === 'armory';
        return isShown(document.getElementById('faction-armoury')) &&
            !isShown(document.getElementById('faction-crimes'));
    }

    // At the top of the armoury tab, so it leaves with the tab. Where that container
    // cannot be found, right above the armoury's own item list.
    function placePanel(panel) {
        const tab = document.getElementById('faction-armoury');
        if (isShown(tab)) {
            if (panel.parentElement !== tab || tab.firstElementChild !== panel) tab.insertBefore(panel, tab.firstChild);
            return true;
        }
        const list = document.querySelector('li .img-wrap[data-armoryid]')?.closest('ul');
        if (list?.parentElement == null) return false;
        if (panel.nextElementSibling !== list) list.parentElement.insertBefore(panel, list);
        return true;
    }

    // Roles with a loan on its way, and loans sent from this page that went through.
    const panelBusy = new Set();
    const loanedHere = new Set();
    // Why the last press did nothing, when the answer belongs to no row of its own.
    let panelNote = null;

    function loanKey(role) {
        return role.ocKey + '::' + role.occupant.id;
    }

    function panelRows(data) {
        const rows = [];
        for (const role of getCrew()) {
            const state = computeState(role, role.itemId, data);
            if (state == null) continue;
            const done = loanedHere.has(loanKey(role));
            // Somebody who already has the item needs nothing from here, unless it was
            // this page that just gave it to them.
            if (state.kind === 'out' && !done) continue;
            rows.push({ role: role, state: state, done: done, busy: panelBusy.has(role.ocKey), first: focused(role.ocKey) });
        }
        // The roles the player clicked on come first; the rest keep the crimes tab's order.
        return rows.filter(function (row) { return row.first; }).concat(rows.filter(function (row) { return !row.first; }));
    }

    function minutesAgo(at) {
        const minutes = Math.round((Date.now() - at) / 60000);
        if (minutes < 60) return minutes + ' min ago';
        return Math.round(minutes / 60) + ' h ago';
    }

    function addIcon(host, html) {
        const ico = document.createElement('span');
        ico.className = 'silmaril-chip-ico';
        ico.innerHTML = html;
        host.appendChild(ico);
    }

    function addText(host, text) {
        const span = document.createElement('span');
        span.textContent = text;
        host.appendChild(span);
        return span;
    }

    function addButton(host, text, go, onPress) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'silmaril-btn' + (go ? ' silmaril-go' : ' silmaril-ghost');
        button.textContent = text;
        button.addEventListener('click', function (event) {
            event.preventDefault();
            event.stopPropagation();
            onPress();
        });
        host.appendChild(button);
        return button;
    }

    function buildPanelRow(row, ownId) {
        const { role, state } = row;
        const line = document.createElement('div');
        line.className = 'silmaril-r' + (row.first ? ' silmaril-next' : '') +
            (row.done ? ' silmaril-ok' : state.kind === 'fail' ? ' silmaril-fail' : '');
        line.dataset.ocKey = role.ocKey;

        const art = document.createElement('img');
        art.className = 'silmaril-chip-art';
        art.src = '/images/items/' + state.itemId + '/small.png';
        art.alt = '';
        art.addEventListener('error', function () { art.style.display = 'none'; });
        line.appendChild(art);

        const text = document.createElement('div');
        text.className = 'silmaril-rt';
        const item = document.createElement('span');
        item.className = 'silmaril-it';
        item.textContent = state.entry?.name?.trim() || 'Item not seen in the armoury yet';
        const crew = document.createElement('span');
        crew.className = 'silmaril-rc';
        crew.appendChild(document.createTextNode('to '));
        const to = document.createElement('span');
        to.className = 'silmaril-to';
        to.textContent = role.occupant.name + (role.occupant.id === ownId ? ' (you)' : '');
        crew.appendChild(to);
        crew.appendChild(document.createTextNode(' · ' + [role.scenario, role.role].filter(Boolean).join(' · ')));
        text.appendChild(item);
        text.appendChild(crew);
        if (state.kind === 'fail') {
            const error = document.createElement('span');
            error.className = 'silmaril-re';
            error.textContent = state.message;
            error.title = state.message;
            text.appendChild(error);
        }
        line.appendChild(text);

        const action = document.createElement('div');
        action.className = 'silmaril-ra';
        if (row.done) {
            addIcon(action, ICON_CHECK);
            addText(action, 'Loaned');
        } else if (row.busy) {
            addIcon(action, ICON_SPIN);
            addText(action, 'Loaning');
        } else if (state.kind === 'ready' || state.kind === 'fail') {
            addText(action, freeCount(state.entry) + ' free');
            const button = addButton(action, state.kind === 'fail' ? 'Retry' : 'Loan', true, function () {
                loanFromPanel(role);
            });
            button.title = 'Loan one ' + itemName(state) + ' to ' + role.occupant.name + '.';
        } else if (state.kind === 'gone') {
            addText(action, 'None free');
        } else if (state.entry != null) {
            // Counted over the API, with no copy named: Torn only names a stacked item's
            // copies on the armoury page itself, once its section has been opened.
            addText(action, freeCount(state.entry) + ' free');
            const category = categoryOf(state.itemId);
            if (category != null) {
                const link = document.createElement('a');
                link.className = 'silmaril-link';
                link.href = sectionAddress(category);
                link.textContent = 'Open ' + sectionLabel(category);
                link.title = 'Open the ' + sectionLabel(category) + ' section. The Loan button appears here once it has loaded.';
                link.addEventListener('click', function (event) {
                    event.preventDefault();
                    event.stopPropagation();
                    openArmourySection(category);
                });
                action.appendChild(link);
            } else {
                addText(action, 'open its section');
            }
        } else if (apiSyncing) {
            addIcon(action, ICON_SPIN);
            addText(action, 'Reading armoury');
        } else {
            const button = addButton(action, hasApiKey() ? 'Find it' : 'Add API key', false, function () {
                refreshArmoury(state);
            });
            button.title = armouryHintTitle();
            if (apiNote != null) addText(action, apiNote).className = 'silmaril-re';
        }
        line.appendChild(action);
        return line;
    }

    function buildPanel(rows, ownId) {
        const panel = document.createElement('div');
        panel.className = 'silmaril-panel';

        const head = document.createElement('div');
        head.className = 'silmaril-ph';
        const title = document.createElement('span');
        title.className = 'silmaril-pt';
        title.textContent = 'Organized crime kit';
        const waiting = rows.filter(function (row) { return !row.done; }).length;
        const newest = Math.max.apply(null, rows.map(function (row) { return row.role.seen ?? 0; }));
        const sub = document.createElement('span');
        sub.className = 'silmaril-ps';
        sub.textContent = (waiting === 1 ? '1 role needs an item' : waiting + ' roles need an item') +
            (Date.now() - newest > 15 * 60 * 1000 ? ' · crimes tab read ' + minutesAgo(newest) : '');
        title.appendChild(sub);
        head.appendChild(title);
        addButton(head, 'Crimes', false, function () { openFactionTab('crimes'); })
            .title = 'Back to the organized crimes.';
        panel.appendChild(head);

        if (loansDenied) {
            const notice = document.createElement('div');
            notice.className = 'silmaril-notice';
            addIcon(notice, ICON_LOCK);
            addText(notice, 'Armoury loans are not yours to give. Ask an officer to hand these out.');
            panel.appendChild(notice);
            return panel;
        }

        const list = document.createElement('div');
        for (const row of rows) list.appendChild(buildPanelRow(row, ownId));
        panel.appendChild(list);

        const foot = document.createElement('div');
        foot.className = 'silmaril-pf';
        foot.textContent = panelNote ?? 'One press loans one item, to the member named on its row.';
        panel.appendChild(foot);
        return panel;
    }

    function scanLoanPanel() {
        const existing = document.querySelector('.silmaril-panel');
        if (!armouryTabIsActive()) {
            existing?.remove();
            return;
        }
        const rows = panelRows(readLoanState());
        if (rows.length === 0) {
            existing?.remove();
            return;
        }
        // Only what the list is waiting on is worth reading, and both reads keep their
        // own interval, so asking on every scan answers rarely.
        for (const row of rows) {
            if (!row.done) wantedItems.add(row.state.itemId);
        }
        syncArmoury(false);
        syncCrimes(false);

        const ownId = getUser()?.id ?? null;
        const signature = JSON.stringify([loansDenied, apiSyncing, apiNote, hasApiKey(), panelNote, ownId,
            rows.map(function (row) {
                return [row.role.ocKey, row.role.occupant.id, row.role.occupant.name, row.state.kind,
                    row.state.itemId, freeCount(row.state.entry), row.state.message ?? '', row.done, row.busy, row.first];
            }),
            Math.floor(Math.max.apply(null, rows.map(function (row) { return row.role.seen ?? 0; })) / 60000)]);
        let panel = existing;
        if (panel == null || panel.dataset.silmarilSig !== signature) {
            const fresh = buildPanel(rows, ownId);
            fresh.dataset.silmarilSig = signature;
            if (panel != null) panel.replaceWith(fresh);
            panel = fresh;
        }
        if (!placePanel(panel)) {
            panel.remove();
            return;
        }
        if (focus != null && !focus.scrolled && rows.some(function (row) { return row.first; })) {
            focus.scrolled = true;
            panel.scrollIntoView({ block: 'nearest' });
        }
    }

    async function loanFromPanel(role) {
        if (panelBusy.has(role.ocKey)) return;
        // A retry clears the old verdict, so the role is judged on what is true now.
        slotFailures.delete(role.ocKey);
        panelNote = null;
        panelBusy.add(role.ocKey);
        scanLoanPanel();
        let result;
        try {
            result = await performLoan(role);
        } catch (error) {
            console.error(`${LOG_PREFIX} Loan error:`, error);
            result = { ok: false, message: 'The request did not get through. Try again in a moment.' };
        } finally {
            panelBusy.delete(role.ocKey);
        }
        if (result.denied) {
            markDenied();
            return;
        }
        if (result.ok) {
            loanedHere.add(loanKey(role));
            focus?.keys.delete(role.ocKey);
        } else if (result.stale) {
            panelNote = result.message;
        } else {
            slotFailures.set(role.ocKey, result.message);
        }
        scanLoanPanel();
    }

    // --- sending the loan --------------------------------------------------------

    function stripHtml(html) {
        let text;
        try {
            text = new DOMParser().parseFromString(String(html), 'text/html').body?.textContent;
        } catch (e) { /* fall through to the regex strip */ }
        text ??= String(html).replace(/<[^>]*>/g, ' ');
        return text.replace(/\s+/g, ' ').trim().slice(0, 180);
    }

    function looksDenied(message) {
        const lower = String(message ?? '').toLowerCase();
        return DENIAL_MARKERS.some(function (marker) { return lower.includes(marker); });
    }

    function parseLoanResponse(response, text) {
        if (!response.ok || response.redirected) {
            return { success: false, message: 'Torn turned the loan down. Reload the page and try again.' };
        }
        let message;
        let confirmed = false;
        try {
            const json = JSON.parse(text);
            message = stripHtml(json?.message ?? json?.text ?? json?.error ?? (typeof json?.success === 'string' ? json.success : ''));
            if (json?.success === false || json?.success === 0 || json?.error) return { success: false, message };
            confirmed = json?.success === true || json?.success === 1;
        } catch (e) {
            message = stripHtml(text);
        }
        const affirmative = /^(?:you (?:have )?(?:successfully )?(?:loaned|lent)\b.+\bto\s+\S|(?:the |your )?(?:item|loan) (?:has been |was )?(?:successfully )?(?:loaned|lent|completed)(?:\s+to\s|[.!]?$))/i;
        return { success: !looksDenied(message) && (confirmed || affirmative.test(message)), message };
    }

    // Sends one loan, to the member holding one role. The only thing that changes between
    // loaning to yourself and loaning to a crew member is the user field.
    const pendingLoans = new Set();

    async function performLoan(role) {
        // Never from any other tab: see "the armoury tab" above.
        if (!armouryTabIsActive()) {
            return { ok: false, stale: true, message: 'Loans are only sent from the armoury tab.' };
        }
        // Checked against what the crimes tab and the API know now, not what they knew
        // when the list was drawn.
        const current = findCrewRole(role.ocKey);
        const itemId = role.itemId;
        if (loansDenied || current == null || current.occupant.id !== role.occupant.id || current.itemId !== itemId) {
            return { ok: false, stale: true, message: 'This role changed. Open the crimes tab to see who holds it now.' };
        }
        const data = readLoanState();
        const state = computeState(current, itemId, data);
        if (state?.kind !== 'ready' || pendingLoans.has(itemId)) {
            return { ok: false, stale: true, message: 'This loan is no longer available. Check the current role and armoury.' };
        }
        const entry = state.entry;
        const rfcv = getRfcv();
        if (!rfcv) {
            return { ok: false, message: 'Torn turned the loan down. Reload the page and try again.' };
        }

        const armoryId = entry.armoryIds[0];
        const body = new URLSearchParams({
            ajax: 'true',
            step: 'armouryActionItem',
            role: 'loan',
            item: armoryId,
            itemID: itemId,
            type: entry.type ?? '',
            user: current.occupant.name + ' [' + current.occupant.id + ']',
            quantity: '1'
        });

        console.log(`${LOG_PREFIX} Loaning item ${itemId} (armoury id ${armoryId}) to ${current.occupant.name} [${current.occupant.id}]`);
        pendingLoans.add(itemId);
        try {
            const response = await fetch(`/factions.php?rfcv=${encodeURIComponent(rfcv)}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: body.toString()
            });
            const text = await response.text();
            const result = parseLoanResponse(response, text);
            if (result.success) {
                // One copy is out now. For a weapon that means the id just used is spent,
                // but a stacked item keeps its id for as long as the shelf it names has
                // anything left on it - which is exactly when the count outruns the ids.
                const store = getStoredItems();
                const fresh = store[itemId];
                if (fresh?.armoryIds) {
                    const stacked = freeCount(fresh) > fresh.armoryIds.length;
                    if (!stacked) {
                        fresh.armoryIds = fresh.armoryIds.filter(function (id) { return id !== armoryId; });
                    }
                    if (typeof fresh.free === 'number') fresh.free = Math.max(0, fresh.free - 1);
                    if (freeCount(fresh) === 0) fresh.armoryIds = [];
                    // Watched rather than fetched, so an older answer from Torn's cache
                    // cannot put the copy back.
                    fresh.source = 'local';
                    fresh.updated = Date.now();
                    saveItems(store);
                }
                markHeld(itemId, current.occupant.id);
                rememberPossession(current, true);
                return { ok: true, message: result.message };
            }
            if (looksDenied(result.message)) {
                console.warn(`${LOG_PREFIX} Loan refused for permissions:`, result.message);
                return { ok: false, denied: true, message: result.message };
            }
            console.error(`${LOG_PREFIX} Loan request failed:`, text);
            return {
                ok: false,
                message: result.message || 'Torn turned the loan down. Reload the page and try again.'
            };
        } catch (error) {
            console.error(`${LOG_PREFIX} Loan request error:`, error);
            return { ok: false, message: 'The request did not get through. Try again in a moment.' };
        } finally {
            pendingLoans.delete(itemId);
        }
    }

    function markDenied() {
        loansDenied = true;
        document.querySelectorAll('.silmaril-chip-wrap, .silmaril-itembar').forEach(function (el) { el.remove(); });
        showDenialNotice();
        scanLoanPanel();
    }

    function showDenialNotice() {
        const host = document.querySelector('#faction-crimes-root') ?? document.querySelector('#faction-crimes');
        if (host == null || host.querySelector(':scope > .silmaril-notice') != null) return;
        const notice = document.createElement('div');
        notice.className = 'silmaril-notice';
        const ico = document.createElement('span');
        ico.innerHTML = ICON_LOCK;
        ico.style.flexShrink = '0';
        ico.style.display = 'flex';
        const text = document.createElement('span');
        text.textContent = 'Armoury loans are not yours to give. Ask an officer to hand these out.';
        notice.appendChild(ico);
        notice.appendChild(text);
        host.insertBefore(notice, host.firstChild);
    }

    // --- the bar above each crime's slot row -------------------------------------

    function applyItemBar(slotsWrapper, entries, ownId) {
        const host = slotsWrapper.parentElement;
        if (host == null) return;
        let bar = host.querySelector(':scope > .silmaril-itembar');
        const kitted = entries.filter(function (e) { return e.state.kind === 'out'; }).length;
        const missing = entries.filter(function (e) { return e.state.kind === 'ready'; });
        // A bar over a single role would only repeat what its own chip already says.
        if (entries.length < 2) {
            bar?.remove();
            return;
        }
        const signature = JSON.stringify([entries.length, kitted, ownId, missing.map(e =>
            [e.slot.ocKey, e.slot.occupant.id, e.slot.occupant.name, e.state.itemId])]);
        if (bar != null && bar.dataset.silmarilSig === signature) return;
        if (bar == null) {
            bar = document.createElement('div');
            bar.className = 'silmaril-itembar';
            host.insertBefore(bar, slotsWrapper);
        }
        bar.dataset.silmarilSig = signature;
        bar.textContent = '';

        const label = document.createElement('span');
        label.className = 'silmaril-ib-l';
        const count = document.createElement('b');
        count.textContent = kitted + ' of ' + entries.length;
        label.appendChild(count);
        label.appendChild(document.createTextNode(' roles kitted out'));
        bar.appendChild(label);

        if (missing.length > 0) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'silmaril-btn';
            button.textContent = 'Loan ' + missing.length + ' in armoury';
            button.title = 'Opens the armoury tab with these roles at the top of its list.';
            button.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                focusRoles(missing.map(function (e) { return e.slot.ocKey; }));
                openArmoury();
            });
            bar.appendChild(button);
        }
    }

    // Chips belong on crimes that can still be equipped. A finished crime keeps the same
    // markup, so the active tab is what says whether any of this is worth offering.
    //
    // Only a tab that is definitely finished hides them. Matching the other way round -
    // requiring the word "planning" or "recruiting" - swept every chip off the page on a
    // narrow screen, where Torn shortens these labels, and would do it again the next
    // time it renames one. Guessing wrong in this direction shows a chip on a crime that
    // cannot take a loan, which is a chip that reports a refusal; guessing wrong in the
    // other shows nothing at all and looks like a broken script.
    const FINISHED_TABS = ['successful', 'success', 'failure', 'failed', 'completed', 'expired'];

    function crimesTabIsActionable() {
        const active = document.querySelector('[class*="buttonsContainer___"] button[class*="active___"]');
        if (active == null) return true;
        // The whole button, not just its label element: on some layouts Torn renders the
        // name without the tabName wrapper this used to insist on.
        const name = (active.textContent ?? '').trim().toLowerCase();
        return !FINISHED_TABS.some(function (finished) { return name.includes(finished); });
    }

    function scanCrimes() {
        const slotItems = getSlotItemCache();
        discoverSlotItems(slotItems);

        if (loansDenied) {
            document.querySelectorAll('.silmaril-chip-wrap, .silmaril-itembar').forEach(function (el) { el.remove(); });
            showDenialNotice();
            return;
        }
        if (!crimesTabIsActionable()) {
            document.querySelectorAll('.silmaril-chip-wrap, .silmaril-itembar').forEach(function (el) { el.remove(); });
            return;
        }

        const ownId = getUser()?.id ?? null;
        const byRow = new Map();
        slotsAwaitingItems = false;
        slotsOnScreen = false;
        const wrappers = findAllSlotWrappers();
        const data = wrappers.length ? readLoanState() : null;
        // What the armoury tab will be asked to loan: every crime on screen, and every
        // occupied role in it that needs an item.
        const crimesOnScreen = new Set();
        const crew = [];
        for (const wrapper of wrappers) {
            const slot = readSlot(wrapper);
            if (slot == null) continue;
            const itemId = getSlotItemId(slot, slotItems);
            crimesOnScreen.add(slot.ocId);
            if (slot.occupant != null && itemId != null && itemId !== NO_ITEM) {
                crew.push({
                    ocKey: slot.ocKey,
                    ocId: slot.ocId,
                    scenario: slot.scenario,
                    role: slot.role,
                    occupant: { id: slot.occupant.id, name: slot.occupant.name },
                    itemId: itemId
                });
            }
            if (slot.occupant != null) {
                slotsOnScreen = true;
                // Still unexplained: either it needs an item and nobody has said which, or
                // it needs none and nobody has said that either. Only used to decide how
                // hard to keep asking.
                if (itemId == null) slotsAwaitingItems = true;
            }
            const state = computeState(slot, itemId, data);
            const isMine = slot.occupant != null && ownId != null && slot.occupant.id === ownId;
            applyChip(slot, state, isMine);
            if (state == null) continue;
            // A role that already has its item needs nothing from the armoury, so it does
            // not widen the read.
            if (state.kind !== 'out') wantedItems.add(state.itemId);
            const row = wrapper.parentElement;
            if (row == null) continue;
            if (!byRow.has(row)) byRow.set(row, []);
            byRow.get(row).push({ slot: slot, state: state });
        }
        for (const [row, entries] of byRow) {
            applyItemBar(row, entries, ownId);
        }
        // Only from a crimes list the player can see: one left behind a hidden tab may
        // no longer be redrawn, and the API is then the fresher of the two.
        if (crimesOnScreen.size > 0 && wrappers.some(isShown)) recordCrew(crimesOnScreen, crew);
        // Only a page actually showing chips is worth spending a call on, and the sync
        // holds its own interval, so this asks on every scan and answers rarely.
        if (byRow.size > 0) syncArmoury(false);
        // And this one keeps the roles themselves current. Same arrangement: asked on
        // every scan, answered on its own interval, and only while there are roles on
        // screen for it to be about.
        if (slotsOnScreen) syncCrimes(false);
        // A bar whose row lost every chip - a crime that finished, or a tab switch that
        // reused the container - would otherwise sit there claiming nothing.
        document.querySelectorAll('.silmaril-itembar').forEach(function (bar) {
            const row = bar.nextElementSibling;
            if (row == null || !byRow.has(row)) bar.remove();
        });
    }

    // --- wiring ----------------------------------------------------------------

    function addStyle(css) {
        const style = document.createElement('style');
        style.type = 'text/css';
        style.innerHTML = css;
        document.head.appendChild(style);
    }

    function debounce(fn, delay) {
        let timer = null;
        return function () {
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
                timer = null;
                fn();
            }, delay);
        };
    }

    listenForCrimeList();

    function runScan() {
        // Both tabs say which items they are waiting on, and the armoury read covers both.
        wantedItems.clear();
        scanArmoury();
        scanCrimes();
        scanLoanPanel();
    }

    const scheduleScan = debounce(runScan, 150);

    new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
    // Switching faction tabs can be no more than a change of address and of which tab is
    // shown, which the observer above does not hear.
    window.addEventListener('hashchange', scheduleScan);
    // Torn mutates the DOM near-constantly (countdowns, chat, sidebar timers),
    // which can starve the debounced observer callback forever — so the
    // interval calls the scan directly to guarantee it keeps running.
    setInterval(runScan, 1000);
    runScan();
})();
