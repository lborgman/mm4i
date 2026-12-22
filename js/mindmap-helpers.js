// @ts-check

const VERSION = "0.1.001";
logConsoleHereIs(`here is mindmap-helpers.js, module, ${VERSION}`);
if (document.currentScript) throw Error("import .currentScript"); // is module

// const mkElt = window["mkElt"];
// const importFc4i = window["importFc4i"];
// const makeAbsLink = window["makeAbsLink"];

// FIX-ME: Move to Basic-UI.js:
export function isLocalhost() {
    return Boolean(
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname === '[::1]' // IPv6 loopback
    );
}
function usePrerender() {
    if (isLocalhost()) { return false; }
    return true;
}
export function getUrlMindmapsPage() {
    if (usePrerender()) {
        return "./mm4i.html";
    }
    // debugger;
    // Getting rid of prerender and Vercel
    if (-1 == location.host.search("vercel")) {
        return "./mm4i.html";
    }
    return "./mm4i-template.html";
}

// const URL_MINDMAPS_PAGE = "./mm4i.html";
const URL_MINDMAPS_PAGE = getUrlMindmapsPage();

const modTools = await importFc4i("toolsJs");

/* *
 * @typedef {Object} MMformatJmDisplayed
 * @property {Function} get_data
 * @property {Function} get_selected_node
 * @property {boolean|string|undefined} NOT_SAVEABLE
 * @property {Object} mind
 */



export async function getJmDisplayed() {
    const modCustRend = await importFc4i("jsmind-cust-rend");
    const theCustomRenderer = await modCustRend.getOurCustomRenderer();
    const jmDisplayed = theCustomRenderer.THEjmDisplayed;
    return jmDisplayed;
}

/**
 * param {MMformatJmDisplayed} jmDisplayed
 * @param {string} actionTopic
 * */
async function dbSaveMe(actionTopic) {
    const jmDisplayed = await getJmDisplayed();
    // console.warn("%cdbSaveMe", "font-size:20px", { actionTopic, jmDisplayed });
    void DBsaveNowMindmapPlusUndoRedo(jmDisplayed, actionTopic);
}
const ObjDebounceSaveMindmap = {
    callback: dbSaveMe,
    msWait: 300
}
/**
 * @param {Object} jmDisplayed
 * @param {string} actionTopic
 */
function debounceDBsaveNowMindmapPlusUndoRedo(jmDisplayed, actionTopic) {
    // console.warn("debounceDBsaveNowM...", { actionTopic });
    // modTools.callDebounced(ObjDebounceSaveMindmap, jmDisplayed, actionTopic)
    modTools.callDebounced(ObjDebounceSaveMindmap, actionTopic)
}



let undoRedoTreeStyle = false;
/**
 * Use tree or linear style undo.
 *  
 * @param {boolean} useTreeStyle 
 */
export function setUndoRedoTreeStyle(useTreeStyle) {
    const tofStyle = typeof useTreeStyle;
    if (tofStyle != "boolean") throw Error(`Parameter useTreeStyle must be boolean, was "${useTreeStyle}"`)
    undoRedoTreeStyle = useTreeStyle;
}
/**
 * Return true if tree style undo/redo.
 * 
 * @returns boolean
 */
export function getUndoRedoTreeStyle() { return undoRedoTreeStyle; }

/**
 * 
 * param {string} keyName 
 * @param {MMformatJmDisplayed} jmDisplayed 
 */
export async function startUndoRedo(jmDisplayed) {
    const keyName = getJmDisplayKey(jmDisplayed);
    // console.warn("startUndoRedo", { keyName });
    if (!isValidMindmapKey(keyName)) {
        debugger;
        return; // FIX-ME: temporary, should not happen!
    }

    // FIX-ME: remove par jmDisplayed
    // @ts-ignore
    if (!jmDisplayed.get_selected_node) {
        debugger; // eslint-disable-line no-debugger
        throw Error("!jmDisplayed.get_selected_node");
    }
    // checkisformat
    const dbMindmaps = await importFc4i("db-mindmaps");
    // const objBaseMm = (await dbMindmaps.DBgetMindmap(keyName)) || jmDisplayed;
    const objStored = await dbMindmaps.DBgetMindmap(keyName);
    let objBaseMm = jmDisplayed;
    if (objStored) {
        objBaseMm = objStored;
    } else {
        if (document.documentElement.classList.contains("portable-map")) {
            debugger;
            const objDataMind = jmDisplayed.get_data("node_array");
            objDataMind.meta.name = keyName;
            objDataMind.key = keyName;
            // dbMindmaps.DBsetMindmap(keyName, objBaseMm);
            dbMindmaps.DBsetMindmap(keyName, objDataMind);
            debugger;
            objBaseMm = objDataMind;
        } else {
            const msg = `Did not find mindmap key "${keyName}"`;
            console.error(msg);
            debugger;
            throw Error(msg);
        }
    }
    if (undoRedoTreeStyle === undefined) {
        throw Error("setUndoRedoTreeStyle(true/false) has not been called");
    }
    const funBranch = undoRedoTreeStyle ? _ourFunBranch : undefined;
    async function _ourFunBranch(defaultBranch, arrBrancheTopics) {
        if (!Number.isInteger(defaultBranch) || defaultBranch < 0) { throw Error(`Invalid defaultBranch "${defaultBranch}"`); }
        console.log(`  ourFunBranch called with defaultBranch: ${defaultBranch}, arrBranches:`, arrBrancheTopics);
        const importFc4i = window["importFc4i"];
        const modTools = await importFc4i("toolsJs");
        await modTools.waitSeconds(0.5); // Simulate some delay
        const branch = defaultBranch;
        const topic = arrBrancheTopics[branch];
        if (!topic) {
            debugger; // eslint-disable-line no-debugger
            throw Error(`No topic found for branch ${branch}`);
        }
        console.log(`  will redo "${topic}", branch: ${branch}`);
        return branch; // Always return the default branch for now
    }
    const other = {
        selected_id: "root"
    }
    checkIsMMformatStored(objBaseMm, "startUndoRedo, objBaseMm");
    const objInitialState = {
        // objDataMind: objBaseMm,
        objMindStored: objBaseMm,
        other
    }
    checkIsFullMindmapDisplayState(objInitialState, "startUndoRedo");
    const modUndo = await importFc4i("undo-redo-tree");
    modUndo.addUndoRedo(keyName, objInitialState, funBranch);
    document.body.classList.add("has-history");
}

export async function getCurrentFullMindmapDisplayState() {
    const modJsmindDraggable = await importFc4i("mm4i-jsmind.drag-node");
    const jm = modJsmindDraggable.getOurJm();
    if (!jm) throw Error("getCurrentFullMindmapDisplay: .getOurJm() return undefined");
    return getFullMindmapDisplayState(jm);
}

/**
 * 
 * @param {MMformatJmDisplayed} jmDisplayed 
 * @returns 
 */
export async function getFullMindmapDisplayState(jmDisplayed) {
    // @ts-ignore
    const selected_id = jmDisplayed.get_selected_node()?.id || 0;
    const modZoomMove = await importFc4i("zoom-move");
    const zoomed = modZoomMove.getZoomPercentage();
    const moved = modZoomMove.getMoved();
    const other = {
        selected_id,
        zoomed,
        moved
    }
    const objMindStored = jmDisplayed.get_data("node_array");
    checkIsMMformatStored(objMindStored, "getFullMindmapDisplayState, objMindStored", ["key"]);
    const objToSave = {
        objMindStored,
        other
    }
    return objToSave;
}

/** @type {Promise<boolean>} */
let promWantTosave;

/**
 * @param {MMformatJmDisplayed} jmDisplayed 
 * @returns {Promise<boolean>}
 */
async function wantToSave_NOT_SAVEABLE(jmDisplayed, actionTopic) {
    checkIsMMformatJmdisplayed(jmDisplayed, "wantToSave");
    if (hasValidKey()) return true;
    if (jmDisplayed.NOT_SAVEABLE == true) return false;
    // debugger;
    const isExpandOrCollapse =
        actionTopic.startsWith("Expand ")
        ||
        actionTopic.startsWith("Collapse ");
    if (isExpandOrCollapse) return false;
    if (typeof promWantTosave == "undefined") {
        promWantTosave = askSave_NOT_SAVEABLE(jmDisplayed);
    }
    return await promWantTosave;

    function hasValidKey() {
        // const jmName = jmDisplayed.mind.name;
        // if (jmName == undefined) throw Error("jmName == undefined");
        // const [keyName] = jmName.split("/");
        const keyName = getJmDisplayKey(jmDisplayed);
        return isValidMindmapKey(keyName);
    }
}

/**
 * @param {MMformatJmDisplayed} jmDisplayed 
 * @returns {string}
 */
function getJmDisplayKey(jmDisplayed) {
    const jmName = jmDisplayed.mind.name;
    if (jmName == undefined) throw Error("jmName == undefined");
    const [keyMM] = jmName.split("/");
    return keyMM;
}
export async function save_NOT_SAVEABLE(jmDisplayed) {
    // debugger;
    delete jmDisplayed.NOT_SAVEABLE;
    const keyStore = getNextMindmapKey();
    const mindToStore = jmDisplayed.get_data("node_array");
    mindToStore.key = keyStore;
    mindToStore.meta.name = keyStore;
    jmDisplayed.mind.name = keyStore;

    const marker = /** @type {HTMLDivElement} */ (document.getElementById("generated-marker"));
    if (!marker) throw Error(`Did not find "generated-marker"`);
    // marker.style.opacity = "1";
    // marker.style.transition = "left 1s, opacity 2s";
    // marker.style.opacity = "0.7";
    // marker.style.left = "55px";
    // marker.style.backgroundColor = "yellowgreen";
    marker.classList.add("saved");

    await checkInappAndSaveMindmap(keyStore, mindToStore);
    // await startUndoRedo(keyStore, jmDisplayed);
    await startUndoRedo(jmDisplayed);

    const modMdc = await importFc4i("util-mdc");
    const modBasic = await importFc4i("basic-ui");
    const modBear = await importFc4i("bear-html");

    const spanText = marker.firstElementChild;
    if (!spanText) throw Error("Did not find spanText");
    spanText.textContent = "Saved from AI";
    const spanIcon = marker.lastElementChild;
    if (!spanIcon) throw Error("Did not find spanIcon");
    modMdc.replaceMDCicon("playlist_add_check", spanIcon);
    // modMdcOLD.mkMDCsnackbar("Saving mindmap...", 4 * 1000, { "background-color": "blue", "color": "white" });
    modBasic.snackbar("Saving mindmap...", 4 * 1000);

}

/**
 * @param {MMformatJmDisplayed} jmDisplayed 
 * @returns {Promise<boolean>} - true for save
 */
function askSave_NOT_SAVEABLE(jmDisplayed) {
    console.warn("askSave_NOT_SAVEABLE", { jmDisplayed });
    return innerAskSave();
    async function innerAskSave() {
        const tofNS = typeof jmDisplayed.NOT_SAVEABLE;
        if ("string" != tofNS) throw Error(`typeof NOT_SAVEABLE: "${tofNS}" (not "string")`)
        const msgNS = jmDisplayed.NOT_SAVEABLE;
        const modMdc = await importFc4i("util-mdc");
        const modBasic = await importFc4i("basic-ui");
        const modBear = await importFc4i("bear-html");
        const body = mkElt("div", undefined, [
            mkElt("p", undefined, msgNS),
            mkElt("p", undefined, "Do you want to save it?")
        ]);
        // const ans = await modMdcOLD.mkMDCdialogConfirm(body, "Yes", "No");
        const ans = true;
        if (ans) {
            // debugger;

            const mindToStore = jmDisplayed.get_data("node_array");
            const rootTopic = getRootTopic(mindToStore);
            if (await getMindMapKeyFromTopic(rootTopic)) {
                // debugger;

                /** @type {HTMLButtonElement|undefined} */
                let btnOk;
                const pFeedback = mkElt("p");
                pFeedback.style.color = "red";

                const inp = modMdc.mkMDCtextFieldInput();
                const suggestTopic = `${rootTopic} - ${(new Date()).toISOString().slice(0, 10)}`;
                const tf = modMdc.mkMDCtextField("Choose new mindmap name", inp, suggestTopic);
                const checkValidName = async () => {
                    const v = inp.value.trim();
                    const k = await getMindMapKeyFromTopic(v);
                    if (k) {
                        pFeedback.textContent = "There is already a mindmap with this name.";
                        btnOk.inert = true;
                    } else {
                        pFeedback.textContent = "";
                        btnOk.inert = false;
                    }
                }
                inp.addEventListener("input", () => { checkValidName(); })


                tf.style.width = "100%";
                const body = mkElt("div", undefined, [
                    mkElt("h2", undefined, `Mindmap name already used`),
                    mkElt("p", undefined, [
                        `There is already a mindmap named:`,
                        mkElt("div", { style: "font-weight:bold; font-style:italic;" }, rootTopic),
                    ]),
                    tf,
                    pFeedback,
                ]);
                setTimeout(() => {
                    const dlg = body.closest("div.mdc-dialog");
                    btnOk = dlg.querySelector("button");
                    btnOk.inert = true;
                    checkValidName();
                });
                // const res = await modMdcOLD.mkMDCdialogConfirm(body);
                res = true;
                if (!res) return false;
            }
            // debugger;
            await save_NOT_SAVEABLE(jmDisplayed);
            // not imp
            return true;
        } else {
            jmDisplayed.NOT_SAVEABLE = true;
            const eltMarker = document.getElementById("generated-marker");
            if (!eltMarker) throw Error('Did not find "generated-marker"');
            const style = eltMarker.style;
            style.background = "blue";
            style.color = "white";
            style.outline = "solid 1px";
            style.borderRadius = "2px";
            style.padding = "4px";
            style.gap = "4px";
            return false;
        }

    }
}
// END askSave_NOT_SAVEABLE(jmDisplayed)

/**
 * 
 * param {string} keyName 
 * @param {MMformatJmDisplayed} jmDisplayed 
 * @param {string} actionTopic 
 * @param {string} [lastUpdated]
 * @param {string} [lastSynced]
 * @param {string} [privacy]
 * @returns 
 */
export async function saveMindmapPlusUndoRedo(jmDisplayed, actionTopic, lastUpdated, lastSynced, privacy) {
    if (actionTopic != "SAVE") {
        if (!(await wantToSave_NOT_SAVEABLE(jmDisplayed, actionTopic))) return;
    } else {
        const keyName = getJmDisplayKey(jmDisplayed);
        if (isValidMindmapKey(keyName)) {
            debugger;
            throw Error(`keyName == "${keyName}" was valid!`);
        }
        delete jmDisplayed.NOT_SAVEABLE;
        const keyStore = getNextMindmapKey();
        // jmDisplayed.key = keyStore;
        // jmDisplayed.meta.name = keyStore;
        jmDisplayed.mind.name = keyStore;

        await startUndoRedo(jmDisplayed);
    }
    const keyName = getJmDisplayKey(jmDisplayed);

    checkIsMMformatJmdisplayed(jmDisplayed, "saveMindmapPlusUndoRedoX");
    const modUndo = await importFc4i("undo-redo-tree");
    if (!modUndo.hasUndoRedo(keyName)) {
        // await startUndoRedo(keyName, jmDisplayed);
        await startUndoRedo(jmDisplayed);
    }
    const objFullMindmapDisplayState = await getFullMindmapDisplayState(jmDisplayed);
    objFullMindmapDisplayState.objMindStored.key = keyName;

    checkIsFullMindmapDisplayState(objFullMindmapDisplayState, "saveMindmapPlusUndoRedoX");

    modUndo.actionRecordAction(keyName, objFullMindmapDisplayState, actionTopic);
    const objMindData = jmDisplayed.get_data("node_array");
    objMindData.key = keyName;
    // return await dbMindmaps.DBsetMindmap(keyName, jmDisplayed, lastUpdated, lastSynced, privacy);
    // return await dbMindmaps.DBsetMindmap(keyName, objMindData, lastUpdated, lastSynced, privacy);
    return await checkInappAndSaveMindmap(keyName, objMindData, lastUpdated, lastSynced, privacy);
}
async function checkInappAndSaveMindmap(keyName, objMindData, lastUpdated, lastSynced, privacy) {
    // const webbrowserInfo = await modTools.promWebBrowserInfo;
    const webbrowserInfo = await window["promWebBrowserInfo"];
    if (webbrowserInfo && webbrowserInfo.isInApp !== false) {
        // const modMdc = await importFc4i("util-mdc");
        const modBasic = await importFc4i("basic-ui");
        // const modBear = await importFc4i("bear-html");
        // modMdcOLD.mkMDCsnackbar("Did not save because in-app browser");
        modBasic.snackbar("Did not save because in-app browser");
        return;
    }
    const dbMindmaps = await importFc4i("db-mindmaps");
    return await dbMindmaps.DBsetMindmap(keyName, objMindData, lastUpdated, lastSynced, privacy);
    // return await checkInappAndSaveMindmap(keyName, objMindData, lastUpdated, lastSynced, privacy);
}

/**
 * 
 * @param {string} keyName 
 * @returns 
 */
export async function DBundo(keyName) {
    if (arguments.length != 1) { throw Error(`Should have 1 argument: ${arguments.length}`); }
    if (typeof keyName != "string") { throw Error(`keyName is not string: ${typeof keyName}`); }
    const modUndo = await importFc4i("undo-redo-tree");
    // debugger; // eslint-disable-line no-debugger
    const objDataMind = modUndo.actionUndo(keyName);
    if (!objDataMind) {
        console.error("objDataMind is null");
        debugger; // eslint-disable-line no-debugger
    }
    // const dbMindmaps = await importFc4i("db-mindmaps");
    // return await dbMindmaps.DBsetMindmap(keyName, objDataMind);
    return await checkInappAndSaveMindmap(keyName, objDataMind);
}

/**
 * 
 * @param {string} keyName 
 * @returns 
 */
export async function DBredo(keyName) {
    if (arguments.length != 1) { throw Error(`Should have 1 argument: ${arguments.length}`); }
    if (typeof keyName != "string") { throw Error(`keyName is not string: ${typeof keyName}`); }
    const modUndo = await importFc4i("undo-redo-tree");
    // debugger; // eslint-disable-line no-debugger
    const objDataMind = await modUndo.actionRedo(keyName);
    // const dbMindmaps = await importFc4i("db-mindmaps");
    // await dbMindmaps.DBsetMindmap(keyName, objDataMind);
    await checkInappAndSaveMindmap(keyName, objDataMind);
    return objDataMind
}

/**
 * @param {MMformatJmDisplayed} jmDisplayed 
 * @param {string} actionTopic 
 * @returns 
 */
export function DBrequestSaveMindmapPlusUndoRedo(jmDisplayed, actionTopic) {
    // console.warn("DBrequestSaveMindmapPlusUndoRedo", { jmDisplayed, actionTopic });
    if (arguments.length != 2) {
        debugger; // eslint-disable-line no-debugger
        throw Error(`Wrong number of arguments: ${arguments.length} (should be 2)`);
    }
    // if (jmDisplayed.NOT_SAVEABLE) { return false; }
    // if (!wantToSave_NOT_SAVEABLE(jmDisplayed)) return;
    checkIsMMformatJmdisplayed(jmDisplayed, "DBrequestSaveMindmapPlusUndoRedo");
    if (typeof actionTopic != "string") {
        console.error(`actionTopic is not string: ${typeof actionTopic}`);
        debugger; // eslint-disable-line no-debugger
        throw Error(`actionTopic is not string: ${typeof actionTopic}`);
    }
    debounceDBsaveNowMindmapPlusUndoRedo(jmDisplayed, actionTopic)
    return true;
}

/**
 * @param {MMformatJmDisplayed} jmDisplayed 
 * @param {string} actionTopic 
 * @returns 
 */
async function DBsaveNowMindmapPlusUndoRedo(jmDisplayed, actionTopic) {
    // NOT_SAVEABLE
    // if (!wantToSave(jmDisplayed)) return;
    checkIsMMformatJmdisplayed(jmDisplayed, "DBsaveNowMindmapPlusUndoRedo");
    const tofTopic = typeof actionTopic;
    if (tofTopic != "string") { throw Error(`Wrong actionTopic type: ${tofTopic} (should be string)`); }
    const objDataMind = jmDisplayed.get_data("node_array");

    // const metaName = objDataMind.meta.name;
    // if (!metaName) throw Error("Current mindmap has no meta.key");
    // const [keyName] = metaName.split("/");
    // if (!isValidMindmapKey(keyName)) return; // FIX-ME: temporary, should not happen!

    // const resSave = await saveMindmapPlusUndoRedo(keyName, jmDisplayed, actionTopic, (new Date()).toISOString());
    const resSave = await saveMindmapPlusUndoRedo(jmDisplayed, actionTopic, (new Date()).toISOString());
    return resSave;
}

export function getNextMindmapKey() { return "mm-" + new Date().toISOString(); }
export function isValidMindmapKey(str) {
    // Regex breakdown:
    // ^              - start of string
    // m-             - literal "m-"
    // (\d{4})        - year (4 digits)
    // -(\d{2})       - month (2 digits)
    // -(\d{2})       - day (2 digits)
    // T              - literal T
    // (\d{2})        - hours
    // :(\d{2})       - minutes
    // :(\d{2})       - seconds
    // \.(\d{3})      - milliseconds (3 digits)
    // Z              - literal Z (UTC)
    // $              - end of string
    const regex = /^mm-(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{3})Z$/;

    if (!regex.test(str)) return false;

    // Extra safety: parse the date to ensure it's valid
    if (!str.startsWith("mm-")) throw Error(`Did not start with "mm-": "${str}"`);
    const isoPart = str.slice(3); // remove "mm-"
    const date = new Date(isoPart);

    // Check if date is valid and matches the string exactly
    return date instanceof Date &&
        !isNaN(date) &&
        date.toISOString() === isoPart;
}

export function showMindmap(key) {
    const absLink = makeAbsLink(URL_MINDMAPS_PAGE);
    const url = new URL(absLink);
    url.searchParams.set("mindmap", key);
    location.href = url.href;
}

// sync
export async function createAndShowNewMindmap() {
    if (arguments.length != 0) throw Error("This function should no longer have a parameter");
    const jsMindMap = await dialogCreateMindMap();
    if (!jsMindMap) return;
    const keyName = jsMindMap.meta.name;
    console.log({ jsMindMap, keyName });

    const root = jsMindMap.data[0];
    // root.data = {};
    // root.data.shapeEtc = {};
    // root.data.shapeEtc.shape = "jsmind-shape-ellipse";
    root.shapeEtc = {};
    root.shapeEtc.shape = "jsmind-shape-ellipse";

    jsMindMap.key = keyName;
    checkIsMMformatStored(jsMindMap, "createAndShowNewMindmap");

    // const dbMindmaps = await importFc4i("db-mindmaps");
    // const key = await dbMindmaps.DBsetMindmap(keyName, jsMindMap);
    const key = await checkInappAndSaveMindmap(keyName, jsMindMap);
    if (key != keyName) {
        throw Error(`key:"${key}" != keyName:"${keyName}"`)
    }

    showMindmap(keyName);
}

export async function importMindMapFromFile() {
    let fileHandle;
    try {
        [fileHandle] = await window.showOpenFilePicker({
            id: "mindmaps",
            types: [
                {
                    description: "JSON mind maps",
                    accept: {
                        "application/json": [".json"]
                    }
                }
            ],
            excludeAcceptAllOption: true,
            multiple: false
        });
    } catch (err) {
        console.log({ err });
        if (!(err instanceof Error)) { debugger; throw err; }
        if (err.name == "AbortError") {
            console.log("Aborted by user");
            return;
        }
        throw err;
    }
    console.log({ fileHandle });
    // debugger;
    let jsonObject;
    try {
        const file = await fileHandle.getFile();
        const text = await file.text();
        jsonObject = JSON.parse(text);
        console.log({ jsonObject });
        // debugger;
        // return jsonObject;
    } catch (error) {
        console.error("Failed to read or parse JSON:", error);
        return;
    }
    // generateMindmap
    // const nodeArray = nodeArrayFromAI2jsmindFormat(jsonObject);
    debugger;
    const nodeArray = nodeArrayFromAI2jsmindFormat(jsonObject.data);
    console.log({ nodeArray });
    // const jsMindMap = await dialogCreateMindMap();
    // const emptyJsmind = getNewMindmap(rootTopic);
    // const rootTopic = "dummy";
    nodeArray[0].isroot = true;
    const rootTopic = nodeArray[0].topic;
    const ourJsMindMap = getNewMindmap(rootTopic);
    debugger;
    ourJsMindMap.data = nodeArray;


    const keyName = ourJsMindMap.meta.name;
    console.log({ ourJsmind: ourJsMindMap, keyName });

    const root = ourJsMindMap.data[0];
    // root.data = {};
    // root.data.shapeEtc = {};
    // root.data.shapeEtc.shape = "jsmind-shape-ellipse";
    root.shapeEtc = {};
    root.shapeEtc.shape = "jsmind-shape-ellipse";

    ourJsMindMap.key = keyName;
    checkIsMMformatStored(ourJsMindMap, "createAndShowNewMindmap");

    // const dbMindmaps = await importFc4i("db-mindmaps");
    // const key = await dbMindmaps.DBsetMindmap(keyName, jsMindMap);
    const key = await checkInappAndSaveMindmap(keyName, ourJsMindMap);
    if (key != keyName) {
        throw Error(`key:"${key}" != keyName:"${keyName}"`)
    }

    showMindmap(keyName);

}

export async function getMindmap(key) {
    const dbMindmaps = await importFc4i("db-mindmaps");
    return dbMindmaps.DBgetMindmap(key);
}

export function getMindmapTopicO(jsMm) {
    let topic;
    switch (jsMm.format) {
        case "node_tree":
            topic = jsMm.data.topic;
            break;
        case "node_array":
            topic = jsMm.data[0].topic;
            break;
        case "freemind":
            const s = jsMm.data;
            topic = s.match(/<node .*?TEXT="([^"]*)"/)[1];
            break;
        default:
            throw Error(`Unknown mindmap format: ${jsMm.format}`);
    }
    return topic;
}
export async function getMindmapTopic(key) {
    const dbMindmaps = await importFc4i("db-mindmaps");
    const jsMm = await dbMindmaps.DBgetMindmap(key);
    // debugger; // eslint-disable-line no-debugger
    return getMindmapTopicO(jsMm);
}


async function dialogCreateMindMap() {
    const modMdc = await importFc4i("util-mdc");
    const modBasic = await importFc4i("basic-ui");
    const modBear = await importFc4i("bear-html");
    const dbMindmaps = await importFc4i("db-mindmaps");

    const title = mkElt("h2", undefined, "Create new mindmap");
    const pTopicOk = mkElt("p", undefined, "");
    pTopicOk.textContent = "Please input a topic name.";

    debugger;
    // const inpRoot = modMdcOLD.mkMDCtextFieldInput(undefined, "text");
    const { input: inpRoot, wrapper: tfRoot } = modBear.createTextField({ label: "Topic", border: true });
    console.log({ inpRoot, tfRoot });
    // const inpRoot = test.input;

    let btnOk;
    const arrAll = await dbMindmaps.DBgetAllMindmaps();
    inpRoot.addEventListener("input", _evt => {
        const topic = inpRoot.value.trim();
        // console.log({ topic });
        let valid = true;
        if (topic.length === 0) {
            valid = false;
            pTopicOk.textContent = "Please input mindmap topic.";
        }
        if (valid) {
            arrAll.forEach(r => {
                if (!valid) return;
                const mm = r.jsmindmap;
                if (mm.format != "node_array") throw Error(`Expected format "node_array": ${mm.format}`);
                const root = mm.data[0];
                if (root.id != "root") {
                    // throw Error(`Not root: ${root.id}`);
                    const msg = `Not root: ${root.id}`;
                    console.error(msg);
                    debugger;
                    // throw Error(msg);
                }
                const oldTopic = root.topic;
                if (valid && (oldTopic === topic)) {
                    valid = false;
                }
            });
            if (!valid) pTopicOk.textContent = "A mindmap with this name already exists.";
        }
        btnOk.disabled = !valid;
        if (valid) {
            pTopicOk.textContent = "Name is valid";
        }
    });
    // const tfRoot = modMdcOLD.mkMDCtextField("Mindmap name", inpRoot);
    // const tfRoot = test.wrapper;
    const body = mkElt("div", undefined, [
        title,
        tfRoot,
        pTopicOk,
    ]);
    // const res = await modMdcOLD.mkMDCdialogConfirm(body);
    const res = await modBasic.showDialogConfirm(body, undefined, undefined,
        /** @param {HTMLButtonElement} btn */
        (btn) => {
            btnOk = btn;
            btnOk.disabled = true;
        }
    );
    console.log({ res });
    if (res) {
        const rootTopic = inpRoot.value.trim();
        // getNewMindmap(nextKey, rootTopic, author, version, format);
        const emptyJsmind = getNewMindmap(rootTopic);
        // return { jsmindmap: emptyJsmind };
        return emptyJsmind;
    }
}



export async function getMindmapsHits(customKey) {
    // const dbMindmaps = await getDbMindmaps();
    const dbMindmaps = await importFc4i("db-mindmaps");
    const provider = "fc4i"; // FIX-ME:
    const modCustRend = await importFc4i("jsmind-cust-rend");
    const searchedTopic = (await modCustRend.getOurCustomRenderer()).customData2jsmindTopic(customKey, provider);
    const promArrMindmaps = (await dbMindmaps.DBgetAllMindmaps())
        .map(m => {
            const mindmap = m.jsmindmap;
            if (mindmap.format != "node_array") {
                console.error("Wrong mindmap format", { mindmap, m })
                throw Error(`Wrong mindmap format: ${mindmap.format} (should be "node_array")`);
            }
            const nodeData = mindmap.data;
            const hits = [];
            m.hits = hits;
            nodeData.forEach(nd => {
                // const strCustom = nd.custom;
                // if (!strCustom) return;
                // const objCustom = JSON.parse(strCustom);
                // console.log({ nd, objCustom });
                // if (objCustom.key == customKey) { hits.push(nd); }
                if (nd.shapeEtc?.nodeCustom) {
                    const key = nd.shapeEtc.nodeCustom.key;
                    const topic = nd.topic;
                    // FIX-ME: key, provider, better search
                    // if (topic.search(customKey) > 0) { hits.push(nd); };
                    if (key == customKey) { hits.push(nd); };
                    if (topic == searchedTopic) { hits.push(nd); };
                }
            });
            return m;
        })
        .filter(m => m.hits.length > 0);
    return promArrMindmaps;
}

export function getMindmapURL(mkey) {
    const absLink = makeAbsLink(URL_MINDMAPS_PAGE);
    const url = new URL(absLink);
    url.searchParams.set("mindmap", mkey);
    return url;
}
export function mkEltLinkMindmapA(topic, mkey, mhits, provider) {
    // const absLink = makeAbsLink(URL_MINDMAPS_PAGE);
    // const url = new URL(absLink);
    // url.searchParams.set("mindmap", mkey);
    const url = getMindmapURL(mkey);


    // if (!noCache) { url.searchParams.delete("cachemodules"); }
    if (mhits) {
        url.searchParams.set("provider", provider);
        const hits = mhits.map(h => h.id);
        console.log({ hits })
        url.searchParams.set("nodehits", hits);
    }
    const eltA = mkElt("a", undefined, topic);
    // @ts-ignore
    eltA.href = url;
    return eltA;
}





/*
export async function pasteCustomClipDialog() {
    const modMdc = await importFc4i("util-mdc");
    const arrClip = fetchJsmindCopied4Mindmap();
    if (!arrClip) debugger; // eslint-disable-line no-debugger

    let result;
    const info = mkElt("p", undefined, "Link selected node to one of these custom entries:");
    const divPastes = mkElt("div", { id: "jsmind-test-custom-paste" }, info);
    const body = mkElt("div", undefined, [info, divPastes]);
    const arrProm = arrClip.map(async objClip => {
        const div1 = await mkDivOneCustomClip(objClip);
        const thisClip = JSON.parse(JSON.stringify(objClip));
        div1.dataset.clip = JSON.stringify(objClip);
        div1.addEventListener("click", evt => {
            result = thisClip;
            closeDialog();
        });
        return div1;
    });
    const arrElt = await Promise.all(arrProm);
    arrElt.forEach(eltClip => {
        divPastes.appendChild(eltClip);
    });

    const btnCancel = modMdc.mkMDCdialogButton("Cancel", "close");
    const eltActions = modMdc.mkMDCdialogActions([btnCancel]);
    const dlg = await modMdc.mkMDCdialog(body, eltActions);
    function closeDialog() { dlg.mdc.close(); }
    return await new Promise((resolve, reject) => {
        dlg.dom.addEventListener("MDCDialog:closed", OLDerrorHandlerAsyncEvent(async evt => {
            const action = evt.detail.action;
            console.log({ action, result });
            resolve(result);
        }));
    });
}
*/

/*
async function mkDivOneCustomClip(objCustomClip) {
    const modMdc = await importFc4i("util-mdc");
    const modCustRend = await importFc4i("jsmind-cust-rend");
    // const keyRec = await get1Reminder(objCustomClip.key); // FIX-ME: provider
    const key = objCustomClip.key;
    const provider = objCustomClip.provider;
    const keyRec = await (await modCustRend.getOurCustomRenderer()).getCustomRec(key, provider);

    const eltTitle = mkElt("span", undefined, keyRec.title)
    const divClipInner = mkElt("div", { class: "jsmind-test-custom-clip-inner" }, eltTitle);
    const divClip = mkElt("div", { class: "mdc-card jsmind-test-custom-clip" }, divClipInner);
    const blob = keyRec.images[0];
    if (blob) {
        const eltBlob = mkElt("span", { class: "image-bg-contain image-thumb-size" });
        eltBlob.style.backgroundPositionY = "bottom";
        const urlBlob = URL.createObjectURL(blob);
        const urlBg = `url(${urlBlob})`;
        eltBlob.style.backgroundImage = urlBg;
        const divBlob = mkElt("div", { class: "dialog-mindmaps-image" }, eltBlob);
        divClipInner.appendChild(divBlob);
    }
    const btnRemove = modMdcOLD.OLDmkMDCiconButton("close", "Remove from custom clips");
    btnRemove.classList.add("upper-left-remove-button");
    btnRemove.addEventListener("click", evt => {
        evt.stopPropagation();
        removeJsmindCopied4Mindmap(objCustomClip);
        divClip.remove();
    });
    divClip.appendChild(btnRemove);
    return divClip;
}
*/

/*
async function dialogShowCustomClipboard() {
    const modMdc = await importFc4i("util-mdc");
    const modCustRend = await importFc4i("jsmind-cust-rend");
    const arrClip = fetchJsmindCopied4Mindmap();
    console.log({ arrCopied4Mindmap: arrClip });
    const body = mkElt("div", { id: "jsmind-test-custom-clipboard" });
    const ourRend = await modCustRend.getOurCustomRenderer();
    const arrProviders = ourRend.getProviderNames();
    const arrProm = arrClip
        .filter(objClip => arrProviders.includes(objClip.provider))
        .map(objClip => mkDivOneCustomClip(objClip));
    const arrElt = await Promise.all(arrProm);
    arrElt.forEach(eltClip => {
        body.appendChild(eltClip);
    });
    modMdc.mkMDCdialogAlert(body, "Close");
}
*/


/*
export async function dialogAdded2CustomClipboard(objAdded) {
    const modMdc = await importFc4i("util-mdc");
    const divObjAdded = await mkDivOneCustomClip(objAdded);
    divObjAdded.style.width = "100%";
    divObjAdded.style.height = "unset";
    const btnRemove = divObjAdded.lastElementChild;
    if (btnRemove.tagName != "BUTTON") throw Error(`Not button remove: ${btnRemove.tagName}`);
    btnRemove.remove();
    const title = mkElt("h2", undefined, "Copied to custom clipboard");
    const info = mkElt("p", undefined, [
        "To use it open a mindmap and edit a node.",
    ]);
    const btn = modMdcOLD.OLDmkMDCbutton("Show custom clipboard", "raised");
    btn.addEventListener("click", evt => {
        dialogShowCustomClipboard();
        closeDialog();
    });
    const divBtn = mkElt("p", undefined, btn);
    const body = mkElt("div", undefined, [
        title,
        info,
        divObjAdded,
        divBtn
    ])
    const dlg = await modMdc.mkMDCdialogAlert(body, "Close");
    console.log({ dlg });
    function closeDialog() { dlg.mdc.close(); }
}
*/








/*
function setJsmindCopied4Mindmap(strJson) {
    localStorage.setItem("jsmind-copied4mindmap", strJson);
}
function getJsmindCopied4Mindmap() {
    return localStorage.getItem("jsmind-copied4mindmap");
}
*/

/*
export function addJsmindCopied4Mindmap(key, provider) {
    const strJson = JSON.stringify({ key, provider });
    const objAdded = JSON.parse(strJson);
    let arrClips = fetchJsmindCopied4Mindmap() || [];
    arrClips = arrClips.filter(obj => {
        const str = JSON.stringify(obj);
        return str != strJson;
    });
    arrClips.unshift(objAdded);
    const strArr = JSON.stringify(arrClips);
    setJsmindCopied4Mindmap(strArr);
    return objAdded;
}
*/

/*
function removeJsmindCopied4Mindmap(objRemove) {
    const strRemove = JSON.stringify(objRemove);
    const arrOldClips = fetchJsmindCopied4Mindmap() || [];
    const arrNewClips = arrOldClips.filter(obj => {
        const str = JSON.stringify(obj);
        return str != strRemove;
    });
    setJsmindCopied4Mindmap(JSON.stringify(arrNewClips));
}
*/
/*
function fetchJsmindCopied4Mindmap() {
    const strJson = getJsmindCopied4Mindmap();
    if (strJson) {
        const obj = JSON.parse(strJson);
        console.log({ obj });
        if (!Array.isArray(obj)) { return [obj]; }
        return obj;
    }
}
*/
/*
function clearJsmindCopied4Mindmap() {
    // FIX-ME: not used
    console.warn("clearJsmindCopied4Mindmap");
    localStorage.removeItem("jsmind-copied4mindmap");
}
*/



export function getNewMindmap(rootTopic, author, version, format) {
    // if (!keyName) throw Error("No key given for new mindmap");
    const keyName = getNextMindmapKey();
    format = format || "node_array";
    rootTopic = rootTopic || `Jsmind ${format}`;
    version = version || "1.0.0";
    const name = keyName;
    const meta = { name, author, version };
    const mind0 = { meta }
    mind0.format = format;
    switch (format) {
        case "node_array":
            mind0.data = [{ "id": "root", isroot: true, "topic": rootTopic, }];
            break;
        case "node_tree":
            mind0.data = { "id": "root", "topic": rootTopic, };
            break;
        case "freemind":
            mind0.data = `<map version="1.0.1"><node ID="root" TEXT="${rootTopic}"/></map>`;
            break;
        default:
            throw Error(`Bad jsmind map format: ${format}`);
    }
    return mind0;
}



export async function getMindmapPrivacy(key) {
    const dbMindmaps = await importFc4i("db-mindmaps");
    const jsMindmap = await dbMindmaps.DBgetMindmap(key);
    return getMindmapPrivacyFromObject(jsMindmap);
}
export function getMindmapPrivacyFromObject(jsMindmap) {
    // jsMindMap.meta.name = `${metaKey}/${updated}/${synched}/${priv}`;
    const metaName = jsMindmap.meta.name;
    const [_metaKey, _oldUpdated, _lastSynced, savedPrivacy] = metaName.split("/");
    const privacy = savedPrivacy || "private";
    checkIsPrivacyEnum(privacy);
    return privacy;
}

function checkIsPrivacyEnum(privacy) {
    const enumPriv = ["private", "shared"];
    if (!enumPriv.includes(privacy)) {
        debugger; // eslint-disable-line no-debugger
        throw Error(`Not privacy enum: ${privacy}`);
    }
}

/**
 * 
 * @param {string} key 
 * @param {string} newPrivacy 
 * @returns {Promise<any>} 
 */
export async function setMindmapPrivacy(key, newPrivacy) {
    checkIsPrivacyEnum(newPrivacy);
    const dbMindmaps = await importFc4i("db-mindmaps");
    const jsMindmap = await dbMindmaps.DBgetMindmap(key);
    const { lastUpdated, lastSynced, privacy } = dbMindmaps.getMindmapMetaParts(jsMindmap);
    if (privacy == newPrivacy) { return; }

    return saveMindmapPlusUndoRedo(key, jsMindmap, "set privacy", lastUpdated, lastSynced, newPrivacy);
}

/**
 * Get keys for all shareable mindmaps.
 * 
 * @returns {Promise<string[]>}
 */
export async function getSharedMindmaps() {
    const dbMindmaps = await importFc4i("db-mindmaps");
    const arrMindmaps = await dbMindmaps.DBgetAllMindmaps();
    // debugger;
    const arrShared = arrMindmaps
        .filter(mh => {
            const j = mh.jsmindmap;
            const privacy = getMindmapPrivacyFromObject(j);
            return privacy == "shared";
        });
    // .map(mm => mm.key);
    return arrShared;
}



/**
 * Check if obj is in the format for a displayed mindmap.
 *  
 * @param {MMformatJmDisplayed} obj 
 * @param {string} where 
 * 
 * @throws
 */
export function checkIsMMformatJmdisplayed(obj, where) {
    const throwErr = (what) => {
        const msg = `(checkIsMMformatJmdisplayed) ${where}: ${what}`;
        console.error(msg);
        debugger; // eslint-disable-line no-debugger
        throw Error(msg);
    }
    const tofObj = typeof obj;
    if (tofObj != "object") throwErr(`typeof obj == ${tofObj}`);
    const arrTemplate = [
        "data", "event_handles", "initialized", "layout", "mind", "options",
        "shortcut", "version", "view"
    ];
    const objTemplate = Object.fromEntries(arrTemplate.map(item => [item, true]));
    if (!modTools.haveSameKeys(objTemplate, obj, ["NOT_SAVEABLE"])) {
        throw Error("Not isMMformatJsMind");
    }
}


/**
 * Check obj is undo/redo state
 *  
 * @param {Object} obj
 * @param {string} where
 * @throws
 */
export function checkIsFullMindmapDisplayState(obj, where) {
    /**
     * @param {string} what 
     * @throws
     */
    const throwErr = (what) => {
        const msg = `checkIsFullMindmapDisplayState, ${where}: ${what}`
        console.error(msg, obj);
        debugger; // eslint-disable-line no-debugger
        throw Error(msg);
    }
    // const arrTemplate = [ "objDataMind", "other" ]
    const arrTemplate = ["objMindStored", "other"]
    const objTemplate = Object.fromEntries(arrTemplate.map(item => [item, true]));
    if (!modTools.haveSameKeys(objTemplate, obj)) {
        // const msg = `Not a fullDisplayState: ${JSON.stringify(obj)}`;
        const msg = `Not a fullDisplayState`;
        console.error(msg);
        debugger; // eslint-disable-line no-debugger
        throwErr(msg);
    }
    checkIsMMformatStored(obj["objMindStored"], "checkIsFullDisplayState");
}


/**
 * 
 * @param {Object} obj 
 * @param {string} where 
 * @param {string[] | undefined } arrMayMiss;
 * @param {boolean | undefined } allowIsSavedBookmark;
 * @throws
 */
export function checkIsMMformatStored(obj, where, arrMayMiss = undefined, allowIsSavedBookmark = false) {
    const tofWhere = typeof where;
    if (tofWhere != "string") throw Error(`where should be string, is "${tofWhere}`);
    const throwErr = (what) => {
        const msg = `(checkIsMmformatStored) ${where}: ${what}`;
        console.error(msg);
        throw Error(msg);
    }

    const tofAllowBM = typeof allowIsSavedBookmark;
    if (tofAllowBM != "boolean") throwErr(`allowIsSavedBookmark is not boolean: "${tofAllowBM}"`);

    const arrTemplate = [
        "data", "format", "key", "meta"
    ];
    if (allowIsSavedBookmark) {
        if (obj.isSavedBookmark) {
            arrTemplate.push("isSavedBookmark");
        }
    }
    const objTemplate = Object.fromEntries(arrTemplate.map(item => [item, true]));
    if (!modTools.haveSameKeys(objTemplate, obj, arrMayMiss)) {
        throwErr("Not isMMformatStored");
    }

    if (obj.format != "node_array") { throwErr('obj.format != "node_array"'); }
}


/**
 * Expand nodes up until root node.
 *  
 * @param {object} toJmnode 
 * @param {object} jmDisplayed 
 */
export async function ensureNodeVisible(toJmnode, jmDisplayed) {
    if (toJmnode.style.display == "none") {
        const toNodeid = toJmnode.getAttribute("nodeid");
        const node = jmDisplayed.mind.nodes[toNodeid];
        let p = node.parent;
        const parents = [];
        let n = 0;
        while (n++ < 10) {
            if (p.isroot) break;
            if (!p) break;
            // jmDisplayed.expand_node(p);
            parents.push(p);
            p = p.parent;
        }
        let nextP = parents.pop();
        while (nextP) {
            const wasExpanded = nextP.expanded;
            const tofExpanded = typeof wasExpanded;
            if (tofExpanded != "boolean") {
                const msg = `nextP.expanded is not boolean: ${tofExpanded}`;
                console.error(msg);
                debugger; // eslint-disable-line no-debugger
                throw Error(msg);
            }
            if (!wasExpanded) { jmDisplayed.expand_node(nextP); }
            nextP = parents.pop();
            if (!nextP) break;
            // The next statement caused the screen to scroll down. Solution: added "await".
            if (!wasExpanded) { await modTools.waitSeconds(1.0); }
        }
        // Now showing the node instead
        // const topic = node.topic; modMdcOLD.mkMDCsnackbar(`${topic} is currently hidden`);
    }
}

/**
 * 
 * @param {object} jmnodeStart 
 * @param {string} cssClass 
 * @param {object} jmDisplayed 
 */
export function markPathToRoot(jmnodeStart, cssClass, jmDisplayed) {
    // hit-mark
    const tn = jmnodeStart.tagName;
    if (tn != "JMNODE") throw Error(`Expected "JMNODE", but got "${tn}"`);
    const tofClass = typeof cssClass;
    if (tofClass != "string") throw Error(`cssClass should be string, but is "${tofClass}"`);

    const jsMind = window["jsMind"]; // Not defined when loading this module

    const startNodeid = jmnodeStart.getAttribute("nodeid");
    const start_node = jmDisplayed.mind.nodes[startNodeid];
    let parent_node = start_node.parent;
    let n = 0;
    // debugger; // eslint-disable-line no-
    while (n++ < 10) {
        if (!parent_node) break;
        if (parent_node.isroot) break;
        const parentJmNode = jsMind.my_get_DOM_element_from_node(parent_node);
        addSpan4Mark(parentJmNode, cssClass, "search_check_2");
        parent_node = parent_node.parent;
    }

}
const cssClass4Mark = "span-4-mark";
export async function removeAllSpan4marks() {
    const eltJmnodes = document.querySelector("jmnodes");
    if (!eltJmnodes) throw Error("Did not find <jmnode>");
    const arr = [...eltJmnodes.querySelectorAll(`span.${cssClass4Mark}`)];
    arr.forEach(elt => elt.remove());
    await modTools.wait4mutations(eltJmnodes, 50);
    const elt = eltJmnodes.querySelector(`span.${cssClass4Mark}`);
    if (elt) {
        console.log({ elt });
        // debugger;
        const arr = [...eltJmnodes.querySelectorAll(`span.${cssClass4Mark}`)];
        console.log({ arr });
    }
}
/**
 * Add span for hit mark etc
 * 
 * @param {object} eltJmnode 
 * @param {string} cssClass 
 * @param {string} iconName
 * @returns 
 */
export async function addSpan4Mark(eltJmnode, cssClass, iconName) {
    const modMdc = await importFc4i("util-mdc");
    const tofClass = typeof cssClass;
    if (tofClass != "string") throw Error(`cssClass should be "string", was "${tofClass}"`);
    const arrIconNames = [
        "search_check_2",
    ];
    // For woff:
    arrIconNames.forEach(iconName => { modMdc.mkMDCicon(iconName); });
    if (!arrIconNames.includes(iconName)) {
        console.log({ arrIconNames });
        const msg = `addSpan4Mark: iconName "${iconName}" is not supported`;
        console.error(msg);
        debugger; // eslint-disable-line no-debugger
        throw Error(msg);
    }
    const eltOldSpan4mark = eltJmnode.querySelector(`span.${cssClass4Mark}`);
    eltOldSpan4mark?.remove();
    const eltSpan4mark = mkElt("span", undefined);
    eltSpan4mark.classList.add(cssClass4Mark);
    eltSpan4mark.classList.add("material-symbols-outlined");
    eltJmnode.appendChild(eltSpan4mark);
    // eltSpan4mark.appendChild(iconName);
    eltSpan4mark.append(iconName);
    eltSpan4mark.classList.add(cssClass); // .jsmind-hit
}


export async function applyDisplayStateOther(objDisplayStateOther, jm) {
    const modZoomMove = await importFc4i("zoom-move");
    if (typeof objDisplayStateOther != "object") {
        debugger; // eslint-disable-line no-debugger
    }
    const keys = Object.keys(objDisplayStateOther);
    keys.forEach(async key => {
        switch (key) {
            case "selected_id":
                const node_id = objDisplayStateOther["selected_id"];
                jm.select_node(node_id);
                break;
            case "zoomed":
                const zoomed = objDisplayStateOther["zoomed"];
                if (isNaN(zoomed)) throw Error("isNaN(zoomed)");
                if (zoomed == 100) return;
                modZoomMove.setZoomPercentage(zoomed);
                break;
            case "moved":
                const moved = objDisplayStateOther["moved"];
                modZoomMove.setMoved(moved);
                break;
            default:
                debugger; // eslint-disable-line no-debugger
                throw Error(`applyDisplayStateOther, unknown key: ${key}`);
        }
    });
}


export async function checkWebBrowser() {
    // const webbrowserInfo = await modTools.promWebBrowserInfo;
    const webbrowserInfo = await window["promWebBrowserInfo"];
    const missingFeatures = [];
    try {
        new Function('n?.x');
    } catch (err) {
        console.log(err);
        debugger; // eslint-disable-line no-debugger
        missingFeatures.push("Syntax n?.x not recognized");
    }


    const modMdc = await importFc4i("util-mdc");
    const modBasic = await importFc4i("basic-ui");
    const modBear = await importFc4i("bear-html");

    const chkReverseInApp = mkElt("input", { type: "checkbox" });
    const lblReverseInApp = mkElt("label", undefined, ["Pretend revese in-app: ", chkReverseInApp]);
    const divWebbrowserInfoKeys = mkElt("p");
    for (const key in webbrowserInfo) {
        const val = webbrowserInfo[key];
        const divLine = mkElt("div", undefined, [
            mkElt("b", undefined, `${key}: `),
            `${val}`
        ]);
        divWebbrowserInfoKeys.appendChild(divLine);
    }

    const dbMindmaps = await importFc4i("db-mindmaps");
    const arrMindmaps = await dbMindmaps.DBgetAllMindmaps();
    const divNumMindmaps = mkElt("div", undefined,
        mkElt("b", undefined, `Num mindmaps: ${arrMindmaps.length}`));
    const divMindmapsList = mkElt("div");
    divMindmapsList.style = `
            display: flex;
            flex-direction: row;
            gap: 5px;
        `;
    const divMindmaps = mkElt("p", undefined, [divNumMindmaps, divMindmapsList]);

    arrMindmaps.forEach(r => {
        const mm = r.jsmindmap;
        if (mm.format != "node_array") throw Error(`Expected format "node_array": ${mm.format}`);
        const root = mm.data[0];
        if (root.id != "root") throw Error(`Not root: ${root.id}`);
        const eltTopic = mkElt("div", undefined, root.topic);
        eltTopic.style = `
                background: blue;
                color: white;
                padding: 0px 4px;
                border-radius: 2px;
            `;
        divMindmapsList.appendChild(eltTopic)
    });


    const body = mkElt("div", undefined, [
        mkElt("h2", undefined, "Debug in-app"),
        lblReverseInApp,
        divWebbrowserInfoKeys, divMindmaps
    ]);
    setTimeout(() => {
        const scrim = body.closest(".mdc-dialog--open");
        if (!scrim) return;
        // @ts-ignore
        scrim.style.zIndex = "9999";
    }, 500);
    await modMdc.mkMDCdialogConfirm(body, "Continue");
    // console.log("chkReverse", chkReverseInApp.checked);
    // @ts-ignore
    const reverse = chkReverseInApp.checked;
    if (reverse) {
        webbrowserInfo.isInApp = !webbrowserInfo.isInApp;
    }
}


/**
 * Check if nodeArray is a valid mindmap node array 
 * (From Grok)
 * 
 * @param {Object[]} nodeArray 
 * @returns {Object} An object containing:
 *   - `isValid` {boolean}: `true` if the mindmap is valid, `false` otherwise.
 *   - `error` {string|null}: Error message if the mindmap is invalid, or `null` if valid.
 *   - `root` {Object|undefined}
 */
export function isValidMindmapNodeArray(nodeArray) {
    // Check if the array is non-empty
    if (!Array.isArray(nodeArray) || nodeArray.length === 0) {
        return { isValid: false, error: "Node array is empty or not an array" };
    }

    // Collect all node IDs and check for uniqueness
    const idSet = new Set();
    for (const node of nodeArray) {
        // node.id might be 0 so check for undefined here:
        if (node.id == undefined) {
            return { isValid: false, error: `Node missing id: ${JSON.stringify(node)}` };
        }
        if (idSet.has(node.id)) {
            return { isValid: false, error: `Duplicate id found: ${node.id}` };
        }
        idSet.add(node.id);
    }


    const setNodeIds = new Set();
    nodeArray.forEach(n => {
        const id = n.id;
        setNodeIds.add(id);
    });
    let root_node;
    // Groq: Inconsistent, root can have .parentid==0
    nodeArray.forEach(n => {
        const parentid = n.parentid;
        if (!setNodeIds.has(parentid)) {
            if (root_node != undefined) throw Error(`Second root found: ${n.id}, prev: ${root_node.id}`);
            root_node = n;
            root_node.isRoot = true;
            console.log({ root_node });
        }
    });
    if (!root_node) throw Error("Could not find root node");




    // Check for valid parent references and collect parentIds
    // const parentIds = new Set(nodeArray.map(node => node.parentId).filter(id => id !== null && id !== undefined));
    const parentIds = new Set(nodeArray.map(node => node.parentid).filter(id => id !== null && id !== undefined));
    for (const parentId of parentIds) {
        if (!idSet.has(parentId)) {
            return { isValid: false, error: `Invalid parentId: ${parentId} does not exist` };
        }
    }

    // Check for cycles using DFS
    const visited = new Set();
    const recStack = new Set();

    function detectCycle(nodeId, parentPath = []) {
        if (!nodeId) return false; // Skip null/undefined parentIds (root)
        if (recStack.has(nodeId)) {
            return true; // Cycle detected
        }
        if (visited.has(nodeId)) return false; // Already explored, no cycle

        visited.add(nodeId);
        recStack.add(nodeId);

        // Find all children of the current node
        // const children = nodeArray.filter(node => node.parentId === nodeId);
        const children = nodeArray.filter(node => node.parentid === nodeId);
        for (const child of children) {
            if (detectCycle(child.id, [...parentPath, nodeId])) {
                return true;
            }
        }

        recStack.delete(nodeId);
        return false;
    }

    // Start cycle detection from the root
    // const rootNode = root_nodes[0];
    const rootNode = root_node;
    if (detectCycle(rootNode.id)) {
        return { isValid: false, error: "Cycle detected in the mindmap" };
    }

    // Check if all non-root nodes are reachable (no orphans)
    const reachable = new Set([rootNode.id]);
    function markReachable(nodeId) {
        // const children = nodeArray.filter(node => node.parentId === nodeId);
        const children = nodeArray.filter(node => node.parentid === nodeId);
        for (const child of children) {
            reachable.add(child.id);
            markReachable(child.id);
        }
    }
    markReachable(rootNode.id);

    if (reachable.size !== nodeArray.length) {
        console.log({ reachable, nodeArray });
        return { isValid: false, error: "Some nodes are unreachable (orphaned)" };
    }

    return { isValid: true, error: null, root: root_node };
}
export function checkValidMindmapNodeArray(nodeArray) {
    const res = isValidMindmapNodeArray(nodeArray);
    if (!res.isValid) {
        // debugger;
        console.error(`Invalid node array, ${res.error}:`, nodeArray);
        throw Error(`Invalid mindmap node array: ${res.error}`);
    }
}


export function setNewRoot(new_root_node, mindStored, mindmapKey) {

    const newRootId = new_root_node.id;

    ///// Reverse links
    /**
     * 
     * @param {string} id 
     * @returns {Object}
     */
    const get_node = (id) => {
        const arr = mindStored.data.filter(n => n.id == id);
        const lenArr = arr.length;
        if (lenArr != 1) {
            throw Error(`lenArr == ${lenArr}`);
        }
        return arr[0];
    }
    const arrRootPath = [newRootId];
    const objRootPath = {};
    objRootPath[newRootId] = get_node(newRootId);
    let id_in_path = newRootId;
    let n = 0;
    while (n++ < 100 && id_in_path != "root") {
        const arr_node = get_node(id_in_path);
        id_in_path = arr_node.parentid;
        arrRootPath.push(id_in_path);
        const parent_in_path = get_node(id_in_path);
        if (id_in_path != parent_in_path.id) {
            throw Error(`id_in_path != parent_in_path.id`);
        }
        objRootPath[id_in_path] = parent_in_path;
    }

    const currentDirection = new_root_node.direction;
    const newDirection = currentDirection == -1 ? "right" : "left";

    const arrNodes = mindStored.data;


    //// Collect direct kids
    const setSelectedKids = new Set();
    const setOldRootKids = new Set();
    arrNodes.forEach(n => {
        if (n.parentid == "root") {
            // n.parentid = "OLDroot";
            setOldRootKids.add(n);
        }
        if (n.parentid == newRootId) {
            // n.parentid = "OLDselected";
            setSelectedKids.add(n);
        }
    });
    // debugger;




    ///// Walk to root, flip direction and switch root ids
    // let prev_node;
    for (let n = 0; n < arrRootPath.length; n++) {
        const this_id = arrRootPath[n];
        const this_node = objRootPath[this_id];
        const next_id = arrRootPath[n + 1];
        const next_node = next_id ? objRootPath[next_id] : undefined;
        this_node.direction = newDirection;

        if (next_node) {
            this_node.parentid = next_node.id;
        } else {
            if (!this_node.isroot) {
                throw Error(`this_node.isroot == "${this_node.isroot}"`)
            }
            const new_root_id = arrRootPath[0]
            const new_root = objRootPath[new_root_id];
            const new_root_old_id = new_root.id;

            delete new_root.parentid;
            new_root.isroot = true;
            delete new_root.direction;
            new_root.id = "root";

            delete this_node.isroot;
            this_node.parentid = "root";
            this_node.id = new_root_old_id;
        }
        // prev_node = this_node;
    }

    console.log("mindStored.data", mindStored.data);
    // modMMhelpers.checkValidMindmapNodeArray(mindStored.data);
    checkValidMindmapNodeArray(mindStored.data);
    setOldRootKids.forEach(n => { if (!n.isroot) n.parentid = newRootId; });
    console.log("mindStored.data", mindStored.data);
    // debugger;
    // modMMhelpers.checkValidMindmapNodeArray(mindStored.data);
    checkValidMindmapNodeArray(mindStored.data);
    setSelectedKids.forEach(n => n.parentid = "root");
    // modMMhelpers.checkValidMindmapNodeArray(mindStored.data);
    checkValidMindmapNodeArray(mindStored.data);

    ///// Find direct kids of old root pointing at wrong side
    // debugger;
    const wrongSideOfOldRoot = new Set();
    setOldRootKids.forEach(n => {
        if (n.direction != newDirection) { wrongSideOfOldRoot.add(n.id); }
    });

    ////// Search old root kids
    let oldSize = wrongSideOfOldRoot.size;
    let biggerSize = true;
    while (biggerSize) {
        arrNodes.forEach(n => {
            if (wrongSideOfOldRoot.has(n.parentid)) {
                if (n.direction != newDirection) { wrongSideOfOldRoot.add(n.id); }
            }
        });
        const newSize = wrongSideOfOldRoot.size;
        biggerSize = newSize > oldSize;
        oldSize = newSize;
    }

    ////// Flip old root kids
    wrongSideOfOldRoot.forEach(id => {
        const n = get_node(id);
        n.direction = newDirection;
    });




    // history modUndo 
    // const mindmapKey = new URLSearchParams(location.search).get("mindmap");
    const metaKey = mindStored.meta.name.split("/")[0];
    if (metaKey != mindmapKey) throw Error(`metaKey != mindmapKey: ${metaKey} != ${mindmapKey}`);
    // mindStored.key = mindmapKey;
    mindStored.key = metaKey;

    console.log({ mindStored });
    // debugger;
    // modMMhelpers.checkValidMindmapNodeArray(mindStored.data);
    checkValidMindmapNodeArray(mindStored.data);
}



////// From Grok
/**
 * @typedef {Object} CleanNode
 * @property {string} id
 * @property {string} name
 * @property {string} [parentid]   - Omitted on root
 * @property {any} [notes]         - Only if present and not null/undefined
 */

/**
 * Flatten a mind-map tree into a clean, flat array of nodes.
 * Output contains **only**: `id`, `name`, `parentid?`, `notes?`
 *
 * @param {any} tree
 * @param {{ childrenProp?: string }} [options]
 * @returns {CleanNode[]}
 *
 * @example
 * const nodes = flattenMindmapClean(myTree);
 */
export function flattenMindmapClean(tree, { childrenProp = 'children' } = {}) {
    /**
     * Accumulates flattened nodes.
     * @type {CleanNode[]}
     */
    const nodes = [];

    /**
     * Counter for auto-generated IDs.
     * @type {{ value: number }}
     */
    const counter = { value: 0 };

    /**
     * Recursively walks the tree and builds clean nodes.
     *
     * @private
     * @param {any} node
     * @param {string|null} parentIdValue - ID of parent; `null` for root
     * @returns {void}
     */
    function walk(node, parentIdValue = null) {
        if (!node || typeof node !== 'object') return;

        // 1. Stable ID
        // const id = typeof node.id === 'string' && node.id ? node.id : `auto_${counter.value++}`;
        const id = `auto_${counter.value++}`;

        // 2. Clean node with required fields
        /** @type {CleanNode} */
        const theName = typeof node.name === 'string'
            ? node.name
            : (typeof node.topic == "string" ? node.topic : '(no name)');
        const cleanNode = {
            id,
            // name: typeof node.name === 'string' ? node.name : '(no name)'
            name: theName
        };

        // 3. Optional: notes (only if present and truthy)
        if (Object.prototype.hasOwnProperty.call(node, 'notes') && node.notes != null) {
            cleanNode.notes = node.notes;
        }

        // 4. Add parentid — **never on root**
        if (parentIdValue !== null) {
            cleanNode.parentid = parentIdValue;
        }

        // 5. Store
        nodes.push(cleanNode);

        // 6. Children
        const children = Array.isArray(node[childrenProp]) ? node[childrenProp] : [];
        for (const child of children) {
            walk(child, id);
        }
    }

    walk(tree);
    return nodes;
}

/**
 * 
 * @param {Object} objJsonMindmap 
 * @returns {string}
 */
export function getRootTopic(objJsonMindmap) {
    // checkIsMMformatStored(objJsonMindmap, "getRootTopic");
    // @ts-ignore
    const format = objJsonMindmap.format;
    // @ts-ignore
    const data = objJsonMindmap.data;
    switch (format) {
        case "node_tree":
            return data.topic;
            break;
        case "node_array":
            return data[0].topic;
            break;
        case "freemind":
            return data.match(/<node .*?TEXT="([^"]*)"/)[1];
            break;
        default:
            throw Error(`Unknown mindmap format: ${format}`);
    }
}


/**
 * 
 * @param {string} rootTopic 
 * @return {Promise<string|null>}
 */
export async function getMindMapKeyFromTopic(rootTopic) {
    const dbMindmaps = await importFc4i("db-mindmaps");
    const arrAll = await dbMindmaps.DBgetAllMindmaps();
    let key = null;
    arrAll.forEach(rec => {
        const mm = rec.jsmindmap;
        const topic = getRootTopic(mm);
        if (topic == rootTopic) {
            key = mm.key;
            // debugger;
        }
    });
    return key;
}


/**
 * Make node array in jsmind format from AI json.
 *  
 * @param {Object[]} aiJson 
 * @returns {Object[]}
 */
export function nodeArrayFromAI2jsmindFormat(aiJson) {
    // https://chatgpt.com/share/68ab0c5c-abe8-8004-8a37-616c5a28c8ce

    // parentId: Grok AI
    // parent: Claude AI

    ////// .parentId, .parent => .parentid, .text, .name => .topic
    ////// .notes
    let aiNodeArray = aiJson;
    // if (!Array.isArray(aiNodeArray)) throw Error("Expected JSON to be an array");
    if (!Array.isArray(aiNodeArray)) {
        aiNodeArray = flattenMindmapClean(aiJson);
    }
    const nodeArray = aiNodeArray.map(n => {
        // @ts-ignore
        n.expanded = false;
        // @ts-ignore
        if (!n.topic) {
            let topic;
            // @ts-ignore
            if (n.text) topic = n.text;
            // @ts-ignore
            if (n.name) topic = n.name;
            if (!topic) throw Error(`!n.text || !n.name: ${JSON.stringify(n)}`);
            // @ts-ignore
            n.topic = topic;
            // @ts-ignore
            delete n.text;
            // @ts-ignore
            delete n.name;
            // @ts-ignore
            // delete n.expanded;
            n.expanded = false;
        }

        // @ts-ignore
        const parentid = n.parentId || n.parent || n.parentid;
        // @ts-ignore
        delete n.parentId;
        // @ts-ignore
        delete n.parentid; // chatGPT
        // @ts-ignore
        delete n.parent;

        // @ts-ignore
        if (parentid && parentid != "") n.parentid = parentid;

        // @ts-ignore
        const notes = n.notes;
        if (notes) {
            const tofNotes = typeof notes;
            if (tofNotes != "string") { throw Error(`typeof notes == "${tofNotes}`); }
            const shapeEtc = { notes }
            // @ts-ignore
            n.shapeEtc = shapeEtc;
            // @ts-ignore
            delete n.notes;
        }

        return n;
    });


    /*
    /////// find root
    // @ts-ignore
    let root_node;
 
    ////// find root children
    // @ts-ignore
    root_node.isroot = true;
    // @ts-ignore
    const rootId = root_node.id;
    // @ts-ignore
    const rootChildren = [];
    // @ts-ignore
    nodeArray.forEach(n => { if (n.parentid == rootId) rootChildren.push(n); });
    // @ts-ignore
    rootChildren.forEach(n => n.direction = 1);
    */

    return nodeArray;
}
