// @ts-check
const version = "0.2.00";
window["logConsoleHereIs"](`here is db-mindmaps.js, module ${version}`);
if (document.currentScript) throw Error("import .currentScript"); // is module

const importFc4i = window["importFc4i"];
const modIdbCmn = await importFc4i("idb-common");

// const useLocalStorage = true;
const useLocalStorage = false;
const idbStoreMm = "mindmaps";
let strPrefix = "jsmindmap-";

/**
 * @typedef {Object} StoredMindmap
 * @property {string} [key]
 * @property {string} [format]
 * @property {*} data
 * @property {{name:string, [key:string]: *}} meta
 * @property {boolean} [isSavedBookmark]
 */

/**
 * @typedef {Object} FullDisplayState
 * @property {StoredMindmap} objMindStored
 */

/** @param {string} prefix */
export function setDBprefix(prefix) {
    strPrefix = prefix;
    console.warn("setDBprefix", prefix);
}

export async function DBgetAllMindmaps() {
    if (useLocalStorage) {
        const all = [];
        for (let lsKey in localStorage) {
            if (lsKey.startsWith(strPrefix)) {
                const json = localStorage[lsKey];
                const jsmindmap = JSON.parse(json);
                const key = lsKey.substring(strPrefix.length);
                const rec = { key, jsmindmap }
                all.push(rec);
            }
        }
        return all;
    } else {
        // return modIdbCmn.getAll(idbStoreMm);
        /** @type {StoredMindmap[]} */
        const allRecs = await modIdbCmn.getAll(idbStoreMm);
        const allMindmaps = allRecs.filter(rec => {
            const key = rec.key;
            return key !== undefined && key.search("-bookmark-") == -1;
        });
        return allMindmaps.map(jsmindmap => {
            const key = jsmindmap.key;
            if (key === undefined) throw Error("Stored mindmap has no key");
            return { key, jsmindmap };
        });
    }
}
/**
 * 
 * @param {string} keyName 
 * @param {Object} jsMindMap - mindmap in jsMind format (FIX-ME: name of format)
 * @property {Object} jsMindMap.meta
 * @param {string|undefined} lastUpdated - time in UTC format, use this as updated time if given
 * @param {string|undefined} lastSynced - time in UTC format, new time for last sync
 * @param {string|undefined} privacy - "private" or "public", use this as privacy if given
 * @returns {Promise<any>} 
 */
/** @param {string} keyName @param {StoredMindmap} jsMindMap @param {string|undefined} lastUpdated @param {string|undefined} lastSynced @param {string|undefined} privacy */
export async function DBsetMindmap(keyName, jsMindMap, lastUpdated, lastSynced, privacy) {
    if (!jsMindMap.key) {
        debugger; // eslint-disable-line no-debugger
        jsMindMap.key = keyName;
    }
    DBcheckIsMMformatStored(jsMindMap, "DBsetMindmap", undefined);
    // if (keyName !== jsMindMap.meta.name) throw Error(`key=${keyName} but objMindmap.meta.name=${jsMindMap.meta.name}`);
    const metaName = jsMindMap.meta.name;
    const [metaKey, _oldUpdated, _lastSynced, _privacy] = metaName.split("/");
    if (keyName !== metaKey) throw Error(`key=${keyName} but objMindmap.meta.name=${metaKey}`);
    const updated = lastUpdated || (new Date()).toISOString();
    const synched = lastSynced || _lastSynced;
    const priv = privacy || _privacy || "private";
    jsMindMap.meta.name = `${metaKey}/${updated}/${synched}/${priv}`;
    if (useLocalStorage) {
        const lsKey = strPrefix + keyName;
        const json = JSON.stringify(jsMindMap);
        localStorage.setItem(lsKey, json);
    } else {
        return await modIdbCmn.setDbKey(idbStoreMm, keyName, jsMindMap);
    }
}
/**
 * 
 * @param {Object} jsMindMap - mindmap in jsMind format (FIX-ME: name of format)
 * @returns {Object} - parts of meta.name
 * @throws {Error} if jsMindMap.meta.name is not defined
 */
/** @param {StoredMindmap} jsMindMap */
export function getMindmapMetaParts(jsMindMap) {
    if (!jsMindMap || !jsMindMap.meta || !jsMindMap.meta.name) {
        console.error("jsMindMap.meta.name is not defined", jsMindMap);
        throw Error("jsMindMap.meta.name is not defined");
    }
    const metaName = jsMindMap.meta.name;
    const [key, lastUpdated, lastSynced, privacy] = metaName.split("/");
    return { key, lastUpdated, lastSynced, privacy };
}

/** @param {string} key */
export async function DBgetMindmap(key) {
    if (useLocalStorage) {
        // throw Error("new obj.meta.name format not implemented yet for localStorage");
        const lsKey = strPrefix + key;
        const json = localStorage.getItem(lsKey);
        if (!json) return;
        return JSON.parse(json);
    } else {
        const obj = await modIdbCmn.getDbKey(idbStoreMm, key);
        if (obj) { DBcheckIsMMformatStored(obj, "DBgetMindmap", undefined); }
        return obj;
    }
}
/** @param {string} key */
export async function DBremoveMindmap(key) {
    if (useLocalStorage) {
        const lsKey = strPrefix + key;
        localStorage.removeItem(lsKey);
    } else {
        // throw Error("NIY");
        return modIdbCmn.deleteDbKey(idbStoreMm, key);
    }
}

/**
 * 
 * @param {object} obj 
 * @param {string} where 
 * @param {string[]|undefined} arrMayMiss 
 */
/** @param {StoredMindmap} obj @param {string} where @param {string[]|undefined} arrMayMiss */
async function DBcheckIsMMformatStored(obj, where, arrMayMiss) {
    const tofWhere = typeof where;
    if (tofWhere != "string") throw Error(`where should be string, is "${tofWhere}`);
    /** @param {*} what */
    const throwErr = (what) => {
        const msg = `(DBcheckIsMmformatStored) ${where}: ${what}`;
        console.error(msg);
        debugger; // eslint-disable-line no-debugger
        throw Error(msg);
    }

    const arrTemplate = [
        "data", "format", "key", "meta"
    ];
    const objTemplate = Object.fromEntries(arrTemplate.map(item => [item, true]));
    const modTools = await importFc4i("toolsJs");
    if (!modTools.haveSameKeys(objTemplate, obj, arrMayMiss)) {
        throw Error("Not DB isMMformatStored");
    }
    if (obj.format != "node_array") throwErr('obj.format != "node_array"');
}



/**
 * 
 * @param {string} keyName 
 * @param {string} bookmarkName 
 * @param {Object} fullDisplayState
 * @returns {Promise<any>} 
 */
/** @param {string} keyName @param {string} bookmarkName @param {FullDisplayState} fullDisplayState */
export async function DBsetMindmapBookmark(keyName, bookmarkName, fullDisplayState) {
    const jsMindMap = fullDisplayState.objMindStored;
    const metaName = jsMindMap.meta.name;
    const [metaKey] = metaName.split("/");
    if (keyName !== metaKey) throw Error(`key=${keyName} but objMindmap.meta.name=${metaKey}`);

    const keyBookmark = `${keyName}-bookmark-${bookmarkName}`;
    // debugger;
    // return modIdbCmn.setDbKey(idbStoreMm, keyBookmark, jsMindMap);
    return await modIdbCmn.setDbKey(idbStoreMm, keyBookmark, fullDisplayState);
}
// dbgetallmindmaps
/** @param {string} keyName */
export async function DBgetAllMindmapBookmarks(keyName) {
    /** @type {StoredMindmap[]} */
    const allRecs = await modIdbCmn.getAll(idbStoreMm);
    const allBookmarks = allRecs.filter(rec => {
        const key = rec.key;
        return key !== undefined && key.search(`${keyName}-bookmark-`) > -1;
    });
    return allBookmarks.map(jsmindmap => {
        const keyBookmark = jsmindmap.key;
        if (keyBookmark === undefined) throw Error("Stored bookmark has no key");
        // debugger;
        const pos = keyBookmark.search("-bookmark-");
        const bmName = keyBookmark.slice(pos + "-bookmark-".length);
        jsmindmap.isSavedBookmark = true;
        return { bmName, jsmindmap, keyBookmark };
    });
}

/** @param {string} key */
export async function DBremoveMindmapBookmark(key) {
    return await modIdbCmn.deleteDbKey(idbStoreMm, key);
}