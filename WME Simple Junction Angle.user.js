// ==UserScript==
// @name         WME Simple Junction Angle
// @namespace    https://github.com/Autotourist/WME-Simple-Junction-Angle
// @version      2026.12.13.1
// @license      GPL-3.0-or-later
// @description  Shows junction angles, arrows and routing instructions in WME.
// @author       Autotourist
// @match        https://www.waze.com/*/editor*
// @match        https://www.waze.com/editor*
// @match        https://beta.waze.com/*/editor*
// @match        https://beta.waze.com/editor*
// @grant        none
// @require      https://cdn.jsdelivr.net/npm/@turf/turf@7/turf.min.js
// @icon         data:image/svg+xml;charset=utf-8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%231e88e5'/><text x='32' y='34' dominant-baseline='central' text-anchor='middle' fill='white' font-family='sans-serif' font-size='34' font-weight='bold'>Ат</text></svg>
// ==/UserScript==

(function () {
    'use strict';

    const WAZE_DEFAULT_STRAIGHT_TOLERANCE = 45.5;
    const STORAGE_ENABLED_KEY = 'wme_simple_ja_enabled';

    const isRu = (navigator.language || navigator.userLanguage || 'en').toLowerCase().startsWith('ru');
    const L = isRu ? {
        tabName: 'Junction Angle',
        title: 'Simple Junction Angle',
        toggleLabel: 'Показывать углы перекрёстков',
        moreScripts: 'Другие скрипты от Autotourist ↗',
        profileUrl: 'https://greasyfork.org/ru/users/1670546-autotourist'
    } : {
        tabName: 'Junction Angle',
        title: 'Simple Junction Angle',
        toggleLabel: 'Show junction angles',
        moreScripts: 'More scripts by Autotourist ↗',
        profileUrl: 'https://greasyfork.org/en/users/1670546-autotourist'
    };

    let sdk;
    let angleFeatures = [];
    let featureCounter = 0;
    let placedMarkers = [];
    let updateTimeout = null;
    let isEnabled = loadEnabledState();

    function loadEnabledState() {
        try {
            const saved = localStorage.getItem(STORAGE_ENABLED_KEY);
            if (saved !== null) return saved === 'true';
        } catch (e) {}
        return true;
    }

    function saveEnabledState(val) {
        try {
            localStorage.setItem(STORAGE_ENABLED_KEY, String(val));
        } catch (e) {}
    }

    async function initSdk() {
        if (window.SDK_INITIALIZED && typeof window.SDK_INITIALIZED.then === 'function') {
            try {
                await window.SDK_INITIALIZED;
            } catch (e) {
                console.error("WME Simple Junction Angle: SDK_INITIALIZED Error", e);
                return;
            }
        } else if (typeof window.getWmeSdk !== 'function') {
            setTimeout(initSdk, 200);
            return;
        }

        try {
            sdk = await window.getWmeSdk({ scriptId: 'wme-simple-junction-angle', scriptName: 'Simple Junction Angle' });
            if (!sdk.State.isReady()) {
                await sdk.Events.once({ eventName: 'wme-ready' });
            }
            setupLayerAndEvents();
            await setupSidebarTab();
            debouncedHandleSelection();
        } catch (e) {
            console.error("WME Simple Junction Angle: SDK Initialization Error", e);
        }
    }

    async function setupSidebarTab() {
        if (!sdk?.Sidebar || typeof sdk.Sidebar.registerScriptTab !== 'function') return;

        const { tabLabel, tabPane } = await sdk.Sidebar.registerScriptTab();
        tabLabel.innerText = L.tabName;
        tabLabel.title = L.title;

        const wrap = document.createElement('div');
        Object.assign(wrap.style, {
            padding: '10px 6px',
            fontSize: '12px',
            color: '#3d3d3d',
            fontFamily: 'sans-serif'
        });

        const header = document.createElement('div');
        Object.assign(header.style, {
            fontWeight: '700',
            fontSize: '13px',
            marginBottom: '10px',
            paddingBottom: '6px',
            borderBottom: '1px solid #e0e0e0'
        });
        header.textContent = L.title;
        wrap.appendChild(header);

        const toggleRow = document.createElement('label');
        Object.assign(toggleRow.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px',
            background: '#f8f9fa',
            border: '1px solid #e4e6e8',
            borderRadius: '6px',
            cursor: 'pointer',
            userSelect: 'none',
            fontWeight: '500'
        });

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = 'wme-simple-ja-toggle';
        checkbox.checked = isEnabled;
        checkbox.style.margin = '0';
        checkbox.style.cursor = 'pointer';

        checkbox.addEventListener('change', () => {
            isEnabled = checkbox.checked;
            saveEnabledState(isEnabled);
            try {
                sdk.Map.setLayerVisibility({ layerName: 'simple_junction_angles', visibility: isEnabled });
            } catch (e) {}
            if (isEnabled) {
                debouncedHandleSelection();
            } else {
                clearFeatures();
            }
        });

        const labelText = document.createElement('span');
        labelText.textContent = L.toggleLabel;

        toggleRow.appendChild(checkbox);
        toggleRow.appendChild(labelText);
        wrap.appendChild(toggleRow);

        const footer = document.createElement('div');
        Object.assign(footer.style, {
            marginTop: '14px',
            paddingTop: '10px',
            borderTop: '1px solid #e0e0e0',
            textAlign: 'center',
            fontSize: '11.5px'
        });

        const authorLink = document.createElement('a');
        authorLink.href = L.profileUrl;
        authorLink.target = '_blank';
        authorLink.rel = 'noopener noreferrer';
        authorLink.textContent = L.moreScripts;
        Object.assign(authorLink.style, {
            color: '#1e88e5',
            textDecoration: 'none',
            fontWeight: '500'
        });
        authorLink.addEventListener('mouseenter', () => { authorLink.style.textDecoration = 'underline'; });
        authorLink.addEventListener('mouseleave', () => { authorLink.style.textDecoration = 'none'; });

        footer.appendChild(authorLink);
        wrap.appendChild(footer);
        tabPane.appendChild(wrap);
    }

    function setupLayerAndEvents() {
        const styleContext = {
            getFillColor: function (ctx) {
                const props = ctx && ctx.feature && ctx.feature.properties ? ctx.feature.properties : {};
                if (props.isAxis) return 'transparent';
                if (props.isOverride) return '#ffaa00';
                if (props.isRoundabout) return '#f3e5f5';
                if (props.isSameName) return '#e6f7ff';
                return '#ffffff';
            },
            getStrokeColor: function (ctx) {
                const props = ctx && ctx.feature && ctx.feature.properties ? ctx.feature.properties : {};
                if (props.isAxis) return '#9c27b0';
                if (props.isOverride) return '#cc0000';
                if (props.isRoundabout) return '#9c27b0';
                if (props.isSameName) return '#0055ff';
                return '#333333';
            },
            getStrokeWidth: function (ctx) {
                const props = ctx && ctx.feature && ctx.feature.properties ? ctx.feature.properties : {};
                return props.isAxis ? 2 : 3;
            },
            getStrokeDash: function (ctx) {
                const props = ctx && ctx.feature && ctx.feature.properties ? ctx.feature.properties : {};
                return props.isAxis ? 'dash' : 'solid';
            },
            getRadius: function (ctx) {
                const props = ctx && ctx.feature && ctx.feature.properties ? ctx.feature.properties : {};
                return props.isAxis ? 0 : 32;
            },
            getLabel: function (ctx) {
                const props = ctx && ctx.feature && ctx.feature.properties ? ctx.feature.properties : {};
                return props.label || '';
            }
        };

        const styleRules = [{
            style: {
                fillColor: '${getFillColor}',
                fillOpacity: 0.95,
                strokeColor: '${getStrokeColor}',
                strokeWidth: '${getStrokeWidth}',
                strokeDashstyle: '${getStrokeDash}',
                pointRadius: '${getRadius}',
                label: '${getLabel}',
                fontColor: '#000000',
                fontSize: '12px',
                fontWeight: '900',
                labelOutlineColor: '#ffffff',
                labelOutlineWidth: 2,
                labelYOffset: 0,
                graphicZIndex: 999999,
                zIndex: 999999
            }
        }];

        try {
            sdk.Map.addLayer({
                layerName: 'simple_junction_angles',
                styleContext: styleContext,
                styleRules: styleRules,
                zIndex: 999999
            });
            sdk.Map.setLayerVisibility({ layerName: 'simple_junction_angles', visibility: isEnabled });
        } catch (e) {
            console.error("WME Simple Junction Angle: Layer creation error", e);
            return;
        }

        sdk.Events.on({ eventName: 'wme-selection-changed', eventHandler: debouncedHandleSelection });
        sdk.Events.on({ eventName: 'wme-after-edit', eventHandler: debouncedHandleSelection });
        sdk.Events.on({ eventName: 'wme-after-undo', eventHandler: debouncedHandleSelection });
        sdk.Events.on({ eventName: 'wme-after-redo-clear', eventHandler: debouncedHandleSelection });
        sdk.Events.on({ eventName: 'wme-map-zoom-changed', eventHandler: debouncedHandleSelection });
        sdk.Events.on({ eventName: 'wme-map-data-loaded', eventHandler: debouncedHandleSelection });

        try {
            sdk.Events.trackDataModelEvents({ dataModelName: 'segments' });
            sdk.Events.trackDataModelEvents({ dataModelName: 'nodes' });
            sdk.Events.trackDataModelEvents({ dataModelName: 'turns' });

            sdk.Events.on({
                eventName: 'wme-data-model-objects-changed',
                eventHandler: function () {
                    const selection = sdk.Editing.getSelection();
                    if (selection && selection.objectType === 'segment' && selection.ids.length === 1) {
                        debouncedHandleSelection();
                    }
                }
            });
        } catch (e) {}
    }

    function debouncedHandleSelection() {
        if (updateTimeout) clearTimeout(updateTimeout);
        updateTimeout = setTimeout(handleSelection, 50);
    }

    function handleSelection() {
        clearFeatures();
        placedMarkers = [];
        if (!isEnabled) return;
        const selection = sdk.Editing.getSelection();
        if (!selection || selection.objectType !== 'segment' || !selection.ids || selection.ids.length !== 1) return;
        const segId = Number(selection.ids[0]);
        const segment = sdk.DataModel.Segments.getById({ segmentId: segId });
        if (!segment) return;

        try {
            processNode(segment, segment.fromNodeId);
        } catch (e) {
            console.error("WME Simple Junction Angle: processNode(fromNodeId) error", e);
        }

        try {
            processNode(segment, segment.toNodeId);
        } catch (e) {
            console.error("WME Simple Junction Angle: processNode(toNodeId) error", e);
        }
    }

    function hasStreetName(streetId) {
        if (!streetId) return false;
        const street = sdk.DataModel.Streets.getById({ streetId: streetId });
        return street && street.name !== null && street.name.trim() !== '';
    }

    function arePointsEqual(c1, c2) {
        return Math.abs(c1[0] - c2[0]) < 1e-9 && Math.abs(c1[1] - c2[1]) < 1e-9;
    }

    function getVectorEnteringNode(segment, nodeId) {
        const coords = segment.geometry.coordinates;
        if (segment.toNodeId === nodeId) {
            const p2 = coords[coords.length - 1];
            let p1 = coords[coords.length - 2];
            for (let i = coords.length - 2; i >= 0; i--) {
                if (!arePointsEqual(coords[i], p2)) {
                    p1 = coords[i];
                    break;
                }
            }
            return { p1, p2 };
        } else {
            const p2 = coords[0];
            let p1 = coords[1];
            for (let i = 1; i < coords.length; i++) {
                if (!arePointsEqual(coords[i], p2)) {
                    p1 = coords[i];
                    break;
                }
            }
            return { p1, p2 };
        }
    }

    function getVectorLeavingNode(segment, nodeId) {
        const coords = segment.geometry.coordinates;
        if (segment.fromNodeId === nodeId) {
            const p1 = coords[0];
            let p2 = coords[1];
            for (let i = 1; i < coords.length; i++) {
                if (!arePointsEqual(coords[i], p1)) {
                    p2 = coords[i];
                    break;
                }
            }
            return { p1, p2 };
        } else {
            const p1 = coords[coords.length - 1];
            let p2 = coords[coords.length - 2];
            for (let i = coords.length - 2; i >= 0; i--) {
                if (!arePointsEqual(coords[i], p1)) {
                    p2 = coords[i];
                    break;
                }
            }
            return { p1, p2 };
        }
    }

    function getJunctionId(segId) {
        try {
            const seg = sdk.DataModel.Segments.getById({ segmentId: segId });
            if (seg && seg.junctionId !== null && seg.junctionId !== undefined) return seg.junctionId;
        } catch (e) {}
        if (typeof window.W !== 'undefined' && window.W.model && window.W.model.segments && window.W.model.segments.objects[segId]) {
            let wSeg = window.W.model.segments.objects[segId];
            if (wSeg.attributes && wSeg.attributes.junctionID) return wSeg.attributes.junctionID;
        }
        if (typeof window.W !== 'undefined' && window.W.model && window.W.model.junctions) {
            let juncs = Object.values(window.W.model.junctions.objects);
            for (let j of juncs) {
                if (j.attributes && Array.isArray(j.attributes.segIDs) && j.attributes.segIDs.includes(segId)) {
                    return j.attributes.id;
                }
            }
        }
        return null;
    }

    function getRaSegmentIds(junctionId) {
        try {
            const junction = sdk.DataModel.Junctions.getById({ junctionId: junctionId });
            if (junction && Array.isArray(junction.segmentIds) && junction.segmentIds.length > 0) return junction.segmentIds;
        } catch (e) {}
        if (typeof window.W !== 'undefined' && window.W.model && window.W.model.junctions && window.W.model.junctions.objects[junctionId]) {
            return window.W.model.junctions.objects[junctionId].attributes.segIDs || [];
        }
        return [];
    }

    function isSegmentDirectedTowardsNode(segment, nodeId) {
        if (!segment || !nodeId) return false;
        const canGoAtoB = Boolean(segment.isAtoB || segment.isTwoWay);
        const canGoBtoA = Boolean(segment.isBtoA || segment.isTwoWay);
        if (segment.toNodeId === nodeId && canGoAtoB) return true;
        if (segment.fromNodeId === nodeId && canGoBtoA) return true;
        return false;
    }

    function isSegmentDirectedAwayFromNode(segment, nodeId) {
        if (!segment || !nodeId) return false;
        const canGoAtoB = Boolean(segment.isAtoB || segment.isTwoWay);
        const canGoBtoA = Boolean(segment.isBtoA || segment.isTwoWay);
        if (segment.fromNodeId === nodeId && canGoAtoB) return true;
        if (segment.toNodeId === nodeId && canGoBtoA) return true;
        return false;
    }

    function isTurnPermitted(fromSeg, nodeId, toSeg) {
        if (!fromSeg || !toSeg || !nodeId) return false;
        if (!isSegmentDirectedTowardsNode(fromSeg, nodeId)) return false;
        if (!isSegmentDirectedAwayFromNode(toSeg, nodeId)) return false;

        try {
            return Boolean(sdk.DataModel.Turns.isTurnAllowed({
                fromSegmentId: fromSeg.id,
                nodeId: nodeId,
                toSegmentId: toSeg.id
            }));
        } catch (e) {
            try {
                const turns = sdk.DataModel.Turns.getTurnsThroughNode({ nodeId: nodeId });
                if (Array.isArray(turns)) {
                    const found = turns.find(t => t.fromSegmentId === fromSeg.id && t.toSegmentId === toSeg.id);
                    if (found) return Boolean(found.isAllowed);
                }
            } catch (err) {}
            return false;
        }
    }

    function canDriveTowards(segId, nodeId) {
        if (!nodeId) return false;
        const seg = sdk.DataModel.Segments.getById({ segmentId: segId });
        if (!seg || !isSegmentDirectedTowardsNode(seg, nodeId)) return false;

        const node = sdk.DataModel.Nodes.getById({ nodeId: nodeId });
        if (!node) return false;

        for (let outId of node.connectedSegmentIds) {
            const outSeg = sdk.DataModel.Segments.getById({ segmentId: outId });
            if (outSeg && isTurnPermitted(seg, nodeId, outSeg)) return true;
        }
        return false;
    }

    function getRaSegAtNode(junctionId, nodeId) {
        const raSegmentIds = getRaSegmentIds(junctionId);
        for (let id of raSegmentIds) {
            if (canDriveTowards(id, nodeId)) return sdk.DataModel.Segments.getById({ segmentId: id });
        }
        return null;
    }

    function processNode(inSegment, nodeId) {
        if (!nodeId || !canDriveTowards(inSegment.id, nodeId)) return;
        const node = sdk.DataModel.Nodes.getById({ nodeId: nodeId });
        if (!node) return;

        let raId = getJunctionId(inSegment.id);
        if (!raId) {
            for (let outId of node.connectedSegmentIds) {
                if (outId === inSegment.id) continue;
                let jId = getJunctionId(outId);
                if (jId) { raId = jId; break; }
            }
        }

        if (raId && getRaSegmentIds(raId).length > 0) {
            processRoundabout(inSegment, nodeId, raId);
            return;
        }

        const inVec = getVectorEnteringNode(inSegment, nodeId);
        const inAngle = turf.bearing(turf.point(inVec.p1), turf.point(inVec.p2));
        let turns = [];
        try {
            turns = sdk.DataModel.Turns.getTurnsThroughNode({ nodeId: nodeId }) || [];
        } catch (e) {}

        node.connectedSegmentIds.forEach(outId => {
            if (outId === inSegment.id) return;
            const outSegment = sdk.DataModel.Segments.getById({ segmentId: outId });
            if (!outSegment || !isTurnPermitted(inSegment, nodeId, outSegment)) return;

            const outVec = getVectorLeavingNode(outSegment, nodeId);
            const outAngle = turf.bearing(turf.point(outVec.p1), turf.point(outVec.p2));
            let dev = (outAngle - inAngle + 540) % 360 - 180;
            const innerAngle = Math.round(180 - Math.abs(dev));
            const isSameName = Boolean(inSegment.primaryStreetId && outSegment.primaryStreetId && (inSegment.primaryStreetId === outSegment.primaryStreetId));
            const turn = turns.find(t => t.fromSegmentId === inSegment.id && t.toSegmentId === outId);
            const opCode = turn?.instructionOpCode ?? turn?.instructionOpcode;

            let arrowData = (opCode && opCode !== 'NONE') ? getArrowByOpCode(opCode) : (isSameName ? getArrowForSameName(dev) : getArrowForDifferentName(dev));
            drawMarker(node.geometry.coordinates, outAngle, `${arrowData.arrow}\n${innerAngle}°\n${arrowData.text}`, isSameName, !!(opCode && opCode !== 'NONE'), false, outAngle);
        });
    }

    function processRoundabout(inSegment, entryNodeId, junctionId) {
        const raSegmentIds = getRaSegmentIds(junctionId);
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, ptCount = 0;
        let raNodes = new Set();
        raSegmentIds.forEach(id => {
            const s = sdk.DataModel.Segments.getById({ segmentId: id });
            if (s) {
                if (s.fromNodeId) raNodes.add(s.fromNodeId);
                if (s.toNodeId) raNodes.add(s.toNodeId);
                s.geometry.coordinates.forEach(c => {
                    minX = Math.min(minX, c[0]); maxX = Math.max(maxX, c[0]);
                    minY = Math.min(minY, c[1]); maxY = Math.max(maxY, c[1]);
                    ptCount++;
                });
            }
        });
        if (ptCount === 0) return;
        const centerPt = turf.point([(minX + maxX) / 2, (minY + maxY) / 2]);
        const entryNode = sdk.DataModel.Nodes.getById({ nodeId: entryNodeId });
        if (!entryNode) return;
        const entryPt = turf.point(entryNode.geometry.coordinates);
        const bearingIn = turf.bearing(centerPt, entryPt);

        addFeature({ type: 'LineString', coordinates: [entryPt.geometry.coordinates, centerPt.geometry.coordinates] }, { isAxis: true });

        let exits = [];
        raNodes.forEach(nId => {
            const node = sdk.DataModel.Nodes.getById({ nodeId: nId });
            if (!node) return;
            node.connectedSegmentIds.forEach(segId => {
                const seg = sdk.DataModel.Segments.getById({ segmentId: segId });
                if (!seg || raSegmentIds.includes(seg.id)) return;
                let raSeg = getRaSegAtNode(junctionId, nId);
                if (raSeg && isTurnPermitted(raSeg, nId, seg)) {
                    const exitPt = turf.point(node.geometry.coordinates);
                    const bearingOut = turf.bearing(centerPt, exitPt);
                    let ccw = (bearingIn - bearingOut + 360) % 360;
                    if (ccw === 0) ccw = 359.9;
                    if (seg.id === inSegment.id) ccw = 360;
                    const phys = getVectorLeavingNode(seg, nId);
                    exits.push({ nodeId: nId, ccwAngle: ccw, bearingOut, physBearing: turf.bearing(turf.point(phys.p1), turf.point(phys.p2)), exitPt, isUturn: (seg.id === inSegment.id) });
                }
            });
        });

        exits.sort((a, b) => a.ccwAngle - b.ccwAngle);
        let exitIdx = 1;
        exits.forEach(e => {
            addFeature({ type: 'LineString', coordinates: [centerPt.geometry.coordinates, e.exitPt.geometry.coordinates] }, { isAxis: true });
            let c = e.ccwAngle;
            let text = "", arrow = "";
            let isNormalAngle = false;

            if (e.isUturn) { text = "U-turn"; arrow = "↩"; }
            else if (c >= 75 && c <= 105) { text = "Right"; arrow = "↱"; isNormalAngle = true; }
            else if (c >= 165 && c <= 195) { text = "Continue"; arrow = "↑"; isNormalAngle = true; }
            else if (c >= 255 && c <= 285) { text = "Left"; arrow = "↰"; isNormalAngle = true; }

            if (!e.isUturn && !isNormalAngle) {
                let suffix = (exitIdx === 1) ? "st" : (exitIdx === 2) ? "nd" : (exitIdx === 3) ? "rd" : "th";
                text = `${exitIdx}${suffix} exit`;
                arrow = "↗";
            }
            if (!e.isUturn) exitIdx++;

            let disp = Math.round(c === 360 ? 0 : c);
            drawMarker(e.exitPt.geometry.coordinates, e.physBearing, `${arrow}\n${disp}°\n${text}`, false, false, true, e.physBearing);
        });
    }

    function drawMarker(baseCoords, bearing, label, isSameName, isOverride, isRoundabout, physBearing) {
        const baseDist = getLabelDistance();
        let currentDist = baseDist;
        let pt = turf.destination(turf.point(baseCoords), currentDist, physBearing).geometry;
        let attempts = 0;
        while (attempts < 10) {
            let overlap = false;
            for (let pm of placedMarkers) {
                if (turf.distance(turf.point(pt.coordinates), turf.point(pm)) < baseDist * 0.8) {
                    overlap = true;
                    break;
                }
            }
            if (!overlap) break;
            currentDist += baseDist * 0.25;
            pt = turf.destination(turf.point(baseCoords), currentDist, physBearing).geometry;
            attempts++;
        }
        placedMarkers.push(pt.coordinates);
        addFeature(pt, { label, isSameName, isOverride, isRoundabout, isAxis: false });
    }

    function getArrowForSameName(dev) {
        if (Math.abs(dev) < WAZE_DEFAULT_STRAIGHT_TOLERANCE) return { arrow: '↑', text: 'Continue' };
        if (Math.abs(dev) > 134.5) return { arrow: dev > 0 ? '↪' : '↩', text: 'U-turn' };
        return { arrow: dev > 0 ? '↱' : '↰', text: dev > 0 ? 'Right' : 'Left' };
    }

    function getArrowForDifferentName(dev) {
        if (dev > -22.5 && dev <= 22.5) return { arrow: '↑', text: 'Straight' };
        if (dev > 22.5 && dev <= 67.5) return { arrow: '↗', text: 'Slight right' };
        if (dev > 67.5 && dev <= 112.5) return { arrow: '↱', text: 'Right' };
        if (dev > 112.5 && dev <= 157.5) return { arrow: '↘', text: 'Sharp right' };
        if (dev > 157.5 || dev <= -157.5) return { arrow: '↪', text: 'U-turn' };
        if (dev > -157.5 && dev <= -112.5) return { arrow: '↙', text: 'Sharp left' };
        if (dev > -112.5 && dev <= -67.5) return { arrow: '↰', text: 'Left' };
        if (dev > -67.5 && dev <= -22.5) return { arrow: '↖', text: 'Slight left' };
        return { arrow: '?', text: '' };
    }

    function getArrowByOpCode(op) {
        switch (op) {
            case 'CONTINUE': return { arrow: '↑', text: 'Continue' };
            case 'TURN_LEFT': return { arrow: '↰', text: 'Turn left' };
            case 'TURN_RIGHT': return { arrow: '↱', text: 'Turn right' };
            case 'KEEP_LEFT': case 'EXIT_LEFT': return { arrow: '↖', text: op.replace('_', ' ').toLowerCase() };
            case 'KEEP_RIGHT': case 'EXIT_RIGHT': return { arrow: '↗', text: op.replace('_', ' ').toLowerCase() };
            case 'UTURN': return { arrow: '↩', text: 'U-turn' };
            default: return { arrow: '●', text: op };
        }
    }

    function getLabelDistance() {
        const z = Math.round(sdk.Map.getZoomLevel());
        return z >= 22 ? 0.004 : z === 21 ? 0.006 : z === 20 ? 0.010 : z === 19 ? 0.015 : z === 18 ? 0.025 : z === 17 ? 0.040 : z === 16 ? 0.065 : 0.090;
    }

    function addFeature(geometry, properties) {
        const feature = { id: 'simple_ja_' + (++featureCounter), type: 'Feature', geometry, properties };
        angleFeatures.push(feature);
        try { sdk.Map.addFeatureToLayer({ layerName: 'simple_junction_angles', feature }); } catch (e) {}
    }

    function clearFeatures() {
        if (angleFeatures.length > 0) {
            try { sdk.Map.removeAllFeaturesFromLayer({ layerName: 'simple_junction_angles' }); } catch (e) {}
            angleFeatures = [];
        }
    }

    initSdk();
})();
