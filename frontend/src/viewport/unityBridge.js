import { MessageType, envelope, encodeAgents } from './protocol.js';

/**
 * Future Unity WebGL transport. Inject a `send(json: string)` that forwards to
 * unityInstance.SendMessage('UtsavBridge', 'OnMessage', json). Not wired to a build yet.
 */
export class UnityBridge {
  constructor() { this.send = null; }
  connect(send) { this.send = send; }
  disconnect() { this.send = null; }
  get connected() { return typeof this.send === 'function'; }

  _post(type, payload) {
    if (!this.connected) return false;
    this.send(JSON.stringify(envelope(type, payload)));
    return true;
  }
  loadVenue(venue) { return this._post(MessageType.VENUE_LOAD, venue); }
  pushFrame(frame) {
    this._post(MessageType.SIM_STATE, { status: frame.status, time: frame.time });
    this._post(MessageType.AGENTS_UPDATE, encodeAgents(frame.agents));
    return this._post(MessageType.PATHWAYS_UPDATE, frame.pathways);
  }
  showRoute(route) { return this._post(MessageType.ROUTE_SHOW, route); }
  select(selection) { return this._post(MessageType.SELECTION_SET, selection); }
  setCamera(camera) { return this._post(MessageType.CAMERA_SET, camera); }
}
