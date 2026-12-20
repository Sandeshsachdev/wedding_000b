/**
 * Shahi Mahal Gate Journey Controller (Stage 0A -> Stage 0B -> Royal Entrance).
 * 1) Road POV -> Tap/Swipe "Walk to the Shahi Mahal" -> smooth walk toward palace doors.
 * 2) Standing at Carved Teakwood Palace Doors -> Tap button or doors -> 3D swing open -> triggers Dance Video + Kudmayi + Fireworks.
 */
export class ShahiMahalGateController {
  constructor({ onUnlockAudioSilently, onWalkStart, onMainDoorOpen }) {
    this.onUnlockAudioSilently = onUnlockAudioSilently;
    this.onWalkStart = onWalkStart;
    this.onMainDoorOpen = onMainDoorOpen;

    this.gateOverlay = document.getElementById("gate-overlay");
    this.roadScene = document.getElementById("road-pov-scene");
    this.roadCameraRig = document.getElementById("road-camera-rig");
    this.walkRoadBtn = document.getElementById("walk-road-btn");

    this.mainDoorScene = document.getElementById("main-door-scene");
    this.openMainDoorBtn = document.getElementById("open-main-door-btn");

    this._roadWalking = false;
    this._mainDoorReady = false;
    this._mainOpening = false;
    this._timers = [];

    this._bindEvents();
  }

  _bindEvents() {
    const startRoadWalk = () => {
      if (this._roadWalking) return;
      this._roadWalking = true;

      this.onUnlockAudioSilently?.();
      this.onWalkStart?.();
      this.roadCameraRig.classList.add("is-walking");
      this.roadScene.classList.add("is-walking");

      this._timers.push(
        setTimeout(() => {
          this.mainDoorScene.classList.add("is-visible");
          this.mainDoorScene.setAttribute("aria-hidden", "false");
          this._mainDoorReady = true;
        }, 780)
      );

      this._timers.push(
        setTimeout(() => {
          this.roadScene.classList.remove("is-active");
          this.roadScene.classList.add("is-gone");
        }, 1200)
      );
    };

    this.walkRoadBtn.addEventListener("click", startRoadWalk);

    let touchStartY = 0;
    this.roadScene.addEventListener(
      "touchstart",
      (e) => {
        touchStartY = e.touches[0].clientY;
        this.onUnlockAudioSilently?.();
      },
      { passive: true }
    );
    this.roadScene.addEventListener(
      "touchend",
      (e) => {
        if (touchStartY - e.changedTouches[0].clientY > 40) {
          startRoadWalk();
        }
      },
      { passive: true }
    );

    const openMainDoors = (e) => {
      if (e) e.stopPropagation();
      if (!this._mainDoorReady || this._mainOpening) return;
      this._mainOpening = true;

      this.mainDoorScene.classList.add("is-opening");
      this.onMainDoorOpen?.();

      this._timers.push(
        setTimeout(() => {
          this.gateOverlay.classList.add("is-dismissed");
          this.gateOverlay.setAttribute("aria-hidden", "true");
        }, 850)
      );

      this._timers.push(
        setTimeout(() => {
          this.gateOverlay.classList.add("is-gone");
        }, 1450)
      );
    };

    this.openMainDoorBtn.addEventListener("click", openMainDoors);
    this.mainDoorScene.addEventListener("click", openMainDoors);
  }

  resetToRoad() {
    this._timers.forEach((t) => clearTimeout(t));
    this._timers = [];
    this._roadWalking = false;
    this._mainDoorReady = false;
    this._mainOpening = false;

    this.gateOverlay.classList.remove("is-dismissed", "is-gone");
    this.gateOverlay.setAttribute("aria-hidden", "false");
    this.roadScene.classList.remove("is-walking", "is-gone");
    this.roadScene.classList.add("is-active");
    this.roadCameraRig.classList.remove("is-walking");
    this.mainDoorScene.classList.remove("is-visible", "is-opening");
    this.mainDoorScene.setAttribute("aria-hidden", "true");
  }
}
