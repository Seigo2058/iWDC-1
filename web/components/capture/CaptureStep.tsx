"use client";

import { Camera, Zap } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import {
  CaptureBackButton,
  MessagePill,
} from "@/components/capture/CaptureScreen";
import { ProgressText } from "@/components/ui/ProgressText";
import { useLang } from "@/components/i18n/I18nProvider";
import { loadImageFile } from "@/lib/capture/loadImageFile";
import { useT } from "@/lib/i18n/useT";
import { useCaptureStore } from "@/lib/store/useCaptureStore";

type CameraErrorReason = "permission" | "noCamera" | "unsupported" | "camera";

type CameraState =
  | { status: "starting" }
  | { status: "live" }
  | { status: "error"; reason: CameraErrorReason };

const CAMERA_ERROR_KEYS: Record<CameraErrorReason, string> = {
  permission: "capture.capturing.errorPermission",
  noCamera: "capture.capturing.errorNoCamera",
  unsupported: "capture.capturing.errorUnsupported",
  camera: "capture.capturing.errorCamera",
};

// The torch constraint isn't in TypeScript's DOM types yet (Chrome on
// Android supports it; most desktop webcams and iOS don't).
type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean };
type TorchConstraintSet = MediaTrackConstraintSet & { torch?: boolean };

function cameraErrorReason(error: unknown): CameraErrorReason {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "permission";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "noCamera";
  return "camera";
}

/** Shows the rear camera inside the page and captures a frame from it,
 *  instead of handing off to the phone's own camera app (Figma: "User"): the
 *  preview fills the screen, with Back, flash and the hint over it, white
 *  corner marks, and the gallery and shutter on a dark band at the bottom.
 *  On PC the same screen is a rounded column under the site header. Choosing
 *  an existing photo stays available, and is the way forward when the camera
 *  can't be used (permission denied, no camera, or an insecure/unsupported
 *  browser — getUserMedia needs HTTPS or localhost). */
export function CaptureStep() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const setRawImage = useCaptureStore((state) => state.setRawImage);
  const reset = useCaptureStore((state) => state.reset);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [camera, setCamera] = useState<CameraState>({ status: "starting" });
  const [cameraAttempt, setCameraAttempt] = useState(0);
  // null: this camera has no controllable flash, so the button is hidden.
  const [torch, setTorch] = useState<boolean | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    // Strict Mode mounts twice in dev; a stream that arrives after this
    // effect was cleaned up must be stopped, or the camera stays on.
    let cancelled = false;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera({ status: "error", reason: "unsupported" });
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          // Autoplay can still be refused; the preview then starts on the
          // next user gesture, and capture works either way.
          await video.play().catch(() => {});
        }
        if (cancelled) return;
        const [track] = stream.getVideoTracks();
        const capabilities = track?.getCapabilities?.() as TorchCapabilities | undefined;
        setTorch(capabilities?.torch ? false : null);
        setCamera({ status: "live" });
      } catch (error) {
        if (!cancelled) {
          setCamera({ status: "error", reason: cameraErrorReason(error) });
        }
      }
    };
    start();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [cameraAttempt]);

  const handleRetryCamera = () => {
    setErrorMessage(null);
    setTorch(null);
    setCamera({ status: "starting" });
    setCameraAttempt((attempt) => attempt + 1);
  };

  const handleToggleTorch = async () => {
    const [track] = streamRef.current?.getVideoTracks() ?? [];
    if (!track || torch === null) return;
    const next = !torch;
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as TorchConstraintSet] });
      setTorch(next);
    } catch {
      // The flash can be taken by another app or refused mid-stream; hide
      // the button rather than show a state that isn't real.
      setTorch(null);
    }
  };

  const handleShutter = () => {
    const video = videoRef.current;
    if (camera.status !== "live" || !video || !video.videoWidth) return;

    // Capture what the preview shows: it fills its frame (object-cover), so
    // take the same centered region of the sensor frame, at full resolution.
    // The crop step comes next for fine adjustment.
    const { videoWidth, videoHeight, clientWidth, clientHeight } = video;
    const scale = Math.max(clientWidth / videoWidth, clientHeight / videoHeight);
    const width = Math.round(Math.min(videoWidth, clientWidth / scale));
    const height = Math.round(Math.min(videoHeight, clientHeight / scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas
      .getContext("2d")
      ?.drawImage(
        video,
        (videoWidth - width) / 2,
        (videoHeight - height) / 2,
        width,
        height,
        0,
        0,
        width,
        height,
      );

    setIsBusy(true);
    canvas.toBlob(
      (blob) => {
        setIsBusy(false);
        if (!blob) {
          setErrorMessage(t("capture.capturing.errorCapture"));
          return;
        }
        stopCamera();
        setRawImage(blob);
      },
      "image/jpeg",
      0.92,
    );
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setErrorMessage(null);
    const result = await loadImageFile(file, () => setIsBusy(true));
    setIsBusy(false);
    if (result.ok) {
      setRawImage(result.image);
    } else {
      setErrorMessage(
        t(
          result.reason === "invalidFile"
            ? "capture.capturing.errorInvalidFile"
            : "capture.capturing.errorHeicConvert",
        ),
      );
    }
  };

  const handleBack = () => {
    reset();
    router.push(`/${lang}`);
  };

  // One message pill above the frame: an error or progress takes the place
  // of the framing hint.
  const message =
    errorMessage ??
    (isBusy ? <ProgressText text={t("capture.capturing.converting")} /> : null);

  return (
    <div className="relative h-dvh min-h-[32rem] w-full overflow-hidden bg-[#292929] font-brand md:mx-auto md:my-6 md:h-[calc(100dvh-var(--site-header-height)-3rem)] md:max-w-[692px] md:rounded-[32px]">
      <h1 className="sr-only">{t("capture.capturing.heading")}</h1>

      {/* Always rendered so the stream has somewhere to go when it arrives;
          muted + playsInline let iOS autoplay it inline. */}
      <video
        ref={videoRef}
        muted
        playsInline
        autoPlay
        aria-label={t("capture.capturing.heading")}
        className={`absolute inset-0 size-full object-cover ${camera.status === "live" ? "" : "invisible"}`}
      />

      <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-[162px] top-[147px]">
        <span className="absolute left-0 top-0 h-[35px] w-[34px] rounded-tl-[16px] border-l-4 border-t-4 border-white" />
        <span className="absolute right-0 top-0 h-[35px] w-[34px] rounded-tr-[16px] border-r-4 border-t-4 border-white" />
        <span className="absolute bottom-0 left-0 h-[35px] w-[34px] rounded-bl-[16px] border-b-4 border-l-4 border-white" />
        <span className="absolute bottom-0 right-0 h-[35px] w-[34px] rounded-br-[16px] border-b-4 border-r-4 border-white" />
      </div>

      {camera.status === "starting" && (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-white md:text-lg">
          <ProgressText text={t("capture.capturing.starting")} />
        </p>
      )}

      {camera.status === "error" && (
        <div className="absolute inset-x-0 bottom-[137px] top-[147px] flex flex-col items-center justify-center gap-4 px-12 text-center">
          <p className="text-sm text-white md:text-lg">
            {t(CAMERA_ERROR_KEYS[camera.reason])}
          </p>
          {camera.reason !== "unsupported" && (
            <button
              type="button"
              onClick={handleRetryCamera}
              className="flex items-center gap-2 rounded-full border border-white/40 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 md:text-lg"
            >
              <Camera aria-hidden="true" size={18} />
              {t("capture.capturing.openCamera")}
            </button>
          )}
        </div>
      )}

      <div className="absolute left-5 top-[53px]">
        <CaptureBackButton label={t("capture.capturing.back")} onClick={handleBack} />
      </div>

      {/* Hidden while unavailable (most desktop webcams and iOS have no
          controllable flash). */}
      <button
        type="button"
        onClick={handleToggleTorch}
        disabled={torch === null}
        aria-pressed={torch ?? false}
        aria-label={t("capture.capturing.flash")}
        className={`absolute right-5 top-[52px] flex size-[42px] items-center justify-center rounded-full ${torch ? "bg-[#ff8500]/90" : ""} ${torch === null ? "invisible" : ""}`}
      >
        {torch ? (
          <Zap aria-hidden="true" className="size-[22.75px] fill-current text-white" />
        ) : (
          <>
            {/* The design's circle with its shadow, which spills 7px past
                the button on every side. */}
            <Image src="/images/icons/capture-flash-bg.svg" alt="" width={56} height={56} className="absolute -left-[7px] -top-[7px] max-w-none" />
            <Image src="/images/icons/capture-flash-slash.svg" alt="" width={23} height={23} className="relative size-[22.75px]" />
          </>
        )}
      </button>

      {/* One message pill: an error or progress takes the place of the
          framing hint. */}
      <div className="pointer-events-none absolute inset-x-5 top-[93px] flex justify-center">
        <MessagePill alert={errorMessage !== null}>
          {message ?? t("capture.capturing.hint")}
        </MessagePill>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[137px] bg-black/80">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isBusy}
          aria-label={t("capture.capturing.chooseFromLibrary")}
          className="absolute left-5 top-[39px] flex size-[59px] items-center justify-center rounded-[20px] border-[1.25px] border-white/50 bg-white/20 transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          <Image src="/images/icons/capture-gallery.svg" alt="" width={31} height={31} />
        </button>
        <button
          type="button"
          onClick={handleShutter}
          disabled={camera.status !== "live" || isBusy}
          aria-label={t("capture.capturing.shutter")}
          className="absolute left-1/2 top-6 flex size-[90px] -translate-x-1/2 items-center justify-center rounded-full transition active:scale-[0.97] disabled:opacity-50"
        >
          {/* The design's ring with its shadow, larger than the button. */}
          <Image src="/images/icons/capture-shutter-ring.svg" alt="" width={154} height={154} className="pointer-events-none absolute -left-8 -top-5 max-w-none" />
          <Image src="/images/icons/capture-camera.svg" alt="" width={31} height={31} className="relative" />
        </button>
      </div>
    </div>
  );
}
