package jp.yusukeishige.learningrogue;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;

@CapacitorPlugin(
    name = "LearningRogueMicrophone",
    permissions = @Permission(alias = "microphone", strings = Manifest.permission.RECORD_AUDIO)
)
public class LearningRogueMicrophonePlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private PluginCall pending;
    private SpeechRecognizer recognizer;
    private final Runnable timeout = () -> reject("no-speech");

    @PluginMethod
    public void recognize(PluginCall call) {
        main.post(() -> {
            if (pending != null) {
                call.reject("A microphone session is already running.", "busy");
                return;
            }
            if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                call.reject("Speech recognition is unavailable.", "unavailable");
                return;
            }
            pending = call;
            if (getPermissionState("microphone") == PermissionState.GRANTED) start(call);
            else requestPermissionForAlias("microphone", call, "microphonePermission");
        });
    }

    @PermissionCallback
    private void microphonePermission(PluginCall call) {
        main.post(() -> {
            if (pending != call) return;
            if (getPermissionState("microphone") == PermissionState.GRANTED) start(call);
            else reject("not-allowed");
        });
    }

    private void start(PluginCall call) {
        try {
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onPartialResults(Bundle results) {}
                @Override public void onEvent(int eventType, Bundle params) {}

                @Override
                public void onError(int error) {
                    if (pending != call) return;
                    switch (error) {
                        case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: reject("not-allowed"); break;
                        case SpeechRecognizer.ERROR_NO_MATCH:
                        case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: reject("no-speech"); break;
                        case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED:
                        case SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE: reject("unavailable"); break;
                        default: reject("recognition-failed");
                    }
                }

                @Override
                public void onResults(Bundle results) {
                    if (pending != call) return;
                    ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (matches == null || matches.isEmpty()) {
                        reject("no-speech");
                        return;
                    }
                    JSObject response = new JSObject();
                    response.put("alternatives", new JSArray(matches));
                    clear();
                    call.resolve(response);
                }
            });
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("lang", "en-US"));
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
            recognizer.startListening(intent);
            main.postDelayed(timeout, 15_000);
        } catch (RuntimeException error) {
            reject(error instanceof SecurityException ? "not-allowed" : "unavailable");
        }
    }

    @PluginMethod
    public void cancelRecognition(PluginCall call) {
        main.post(() -> {
            String id = call.getString("id");
            if (pending != null && id != null && id.equals(pending.getString("id"))) reject("aborted");
            call.resolve();
        });
    }

    private void reject(String code) {
        PluginCall call = pending;
        clear();
        if (call != null) call.reject("Speech recognition stopped.", code);
    }

    private void clear() {
        pending = null;
        main.removeCallbacks(timeout);
        if (recognizer != null) {
            recognizer.destroy();
            recognizer = null;
        }
    }

    @Override
    protected void handleOnStop() {
        main.post(() -> reject("aborted"));
    }

    @Override
    protected void handleOnDestroy() {
        main.post(() -> reject("aborted"));
    }
}
