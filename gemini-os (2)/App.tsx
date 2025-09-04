/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
// Fix: Create the main App component to orchestrate the application.
import React, {useState, useEffect, useCallback, useRef} from 'react';
import {APP_DEFINITIONS_CONFIG, INITIAL_MAX_HISTORY_LENGTH} from './constants';
import {streamAppContent} from './services/geminiService';
import type {AppDefinition, InteractionData, ToastData} from './types';
import {GeneratedContent} from './components/GeneratedContent';
import {Window} from './components/Window';
import {Icon} from './components/Icon';
import {ParametersPanel} from './components/ParametersPanel';
import {Toast} from './components/Toast';
import {CommandBar} from './components/CommandBar';
import VoiceControlButton, {
  VoiceStatus,
} from './components/VoiceControlButton';

// SpeechRecognition types - not available in standard lib.d.ts
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
  interface SpeechRecognition extends EventTarget {
    // properties
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    maxAlternatives: number;
    // methods
    abort(): void;
    start(): void;
    stop(): void;
    // events
    onaudiostart: (this: SpeechRecognition, ev: Event) => any;
    onaudioend: (this: SpeechRecognition, ev: Event) => any;
    onend: (this: SpeechRecognition, ev: Event) => any;
    onerror: (this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any;
    onnomatch: (this: SpeechRecognition, ev: SpeechRecognitionEvent) => any;
    onresult: (this: SpeechRecognition, ev: SpeechRecognitionEvent) => any;
    onsoundstart: (this: SpeechRecognition, ev: Event) => any;
    onsoundend: (this: SpeechRecognition, ev: Event) => any;
    onspeechstart: (this: SpeechRecognition, ev: Event) => any;
    onspeechend: (this: SpeechRecognition, ev: Event) => any;
    onstart: (this: SpeechRecognition, ev: Event) => any;
  }
  interface SpeechRecognitionEvent extends Event {
    resultIndex: number;
    results: SpeechRecognitionResultList;
  }
  interface SpeechRecognitionErrorEvent extends Event {
    error: string;
    message: string;
  }
}

const App: React.FC = () => {
  const [currentApp, setCurrentApp] = useState<AppDefinition | null>(null);
  const [isAppOpen, setIsAppOpen] = useState(false);
  const [interactionHistory, setInteractionHistory] = useState<
    InteractionData[]
  >([]);
  const [generatedHtml, setGeneratedHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isParametersPanelOpen, setIsParametersPanelOpen] = useState(false);
  const [maxHistoryLength, setMaxHistoryLength] = useState(
    INITIAL_MAX_HISTORY_LENGTH,
  );
  const [isStatefulnessEnabled, setIsStatefulnessEnabled] = useState(
    maxHistoryLength > 0,
  );
  const [toast, setToast] = useState<ToastData | null>(null);

  // Voice control state
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isSpeechApiSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  // Effect to manage statefulness based on history length
  useEffect(() => {
    setIsStatefulnessEnabled(maxHistoryLength > 0);
  }, [maxHistoryLength]);

  // Effect to stream content when interaction history changes
  useEffect(() => {
    if (interactionHistory.length === 0) return;

    const processInteraction = async () => {
      setIsLoading(true);
      setGeneratedHtml('');

      // If statefulness is off, only use the latest interaction
      const historySlice = isStatefulnessEnabled
        ? interactionHistory.slice(0, maxHistoryLength)
        : [interactionHistory[0]];

      const effectiveHistoryLength = isStatefulnessEnabled
        ? maxHistoryLength
        : 1;

      try {
        const stream = streamAppContent(historySlice, effectiveHistoryLength);
        for await (const chunk of stream) {
          setGeneratedHtml((prev) => prev + chunk);
        }
      } catch (error) {
        console.error('Error streaming content:', error);
        setToast({
          message: 'Failed to generate content. Please try again.',
          type: 'error',
        });
        // Display an error message in the content area
        setGeneratedHtml(
          '<div class="p-4 text-red-700 bg-red-100 rounded-lg"><p class="font-bold text-lg">Error</p><p>An unexpected error occurred while generating content.</p></div>',
        );
      } finally {
        setIsLoading(false);
      }
    };

    processInteraction();
  }, [interactionHistory, maxHistoryLength, isStatefulnessEnabled]);

  const showToast = (message: string, type: 'info' | 'success' | 'error') => {
    setToast({message, type});
  };

  const handleInteraction = useCallback((interactionData: InteractionData) => {
    // If statefulness is disabled, reset history with only the new interaction
    if (!isStatefulnessEnabled) {
      setInteractionHistory([interactionData]);
    } else {
      setInteractionHistory((prevHistory) => [
        interactionData,
        ...prevHistory,
      ]);
    }
  }, [isStatefulnessEnabled]);

  const handleOpenApp = (app: AppDefinition) => {
    setCurrentApp(app);
    setIsAppOpen(true);
    setIsParametersPanelOpen(false); // Close parameters panel when opening an app
    handleInteraction({
      id: app.id,
      type: 'app_open',
      elementType: 'icon',
      elementText: app.name,
      appContext: app.id,
    });
  };

  const handleExitToDesktop = () => {
    setIsAppOpen(false);
    setCurrentApp(null);
    setGeneratedHtml('');
    setIsParametersPanelOpen(false);
    // Don't clear interaction history to maintain context if the user re-opens an app
    showToast('Returned to Desktop', 'info');
  };

  const handleToggleParameters = () => {
    setIsParametersPanelOpen(!isParametersPanelOpen);
  };

  const handleUpdateHistoryLength = (newLength: number) => {
    setMaxHistoryLength(newLength);
    showToast(
      `Max history length set to ${newLength}.`,
      'success',
    );
  };

  const handleSetStatefulness = (enabled: boolean) => {
    setIsStatefulnessEnabled(enabled);
    showToast(
      `Statefulness ${enabled ? 'enabled' : 'disabled'}.`,
      'success',
    );
  };

  const handleCommandSubmit = (command: string) => {
    const interaction: InteractionData = {
      id: `command_bar_submit`,
      type: 'command_bar',
      value: command,
      elementType: 'input',
      elementText: 'Command Bar',
      appContext: currentApp?.id ?? null,
    };

    if (!currentApp) {
        // Find if command matches an app name to open it
        const appToOpen = APP_DEFINITIONS_CONFIG.find(
          (app) => command.toLowerCase().includes(app.name.toLowerCase()),
        );
        if (appToOpen) {
          handleOpenApp(appToOpen);
        } else {
          showToast(`Command not recognized: '${command}'`, 'error');
        }
    } else {
        handleInteraction(interaction);
    }
  };

  const handleVoiceControlClick = () => {
    if (!isSpeechApiSupported) return;

    if (voiceStatus === 'listening') {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognitionAPI();
    const recognition = recognitionRef.current;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setVoiceStatus('listening');
    recognition.onend = () => setVoiceStatus('idle');
    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setVoiceStatus('error');
      showToast(`Voice error: ${event.error}`, 'error');
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setVoiceStatus('processing');
      handleCommandSubmit(transcript);
      setTimeout(() => setVoiceStatus('idle'), 1000); // Reset status after processing
    };

    recognition.start();
  };

  return (
    <div className="w-screen h-screen bg-blue-300 font-sans flex items-center justify-center overflow-hidden bg-cover bg-center" style={{backgroundImage: 'url(https://source.unsplash.com/random/1920x1080?nature)'}}>
      <div className="absolute top-0 left-0 right-0 h-8 bg-gray-800/80 backdrop-blur-sm z-20" />
      <div className="absolute bottom-0 left-0 right-0 h-12 bg-gray-800/80 backdrop-blur-sm z-20" />
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {!isAppOpen && !isParametersPanelOpen ? (
        // Desktop View
        <div className="flex flex-wrap justify-center items-center">
          {APP_DEFINITIONS_CONFIG.map((app) => (
            <Icon key={app.id} app={app} onInteract={() => handleOpenApp(app)} />
          ))}
        </div>
      ) : (
        // Window View
        <Window
          title={isParametersPanelOpen ? 'Parameters' : (currentApp?.name || 'Application')}
          onClose={handleExitToDesktop}
          isAppOpen={isAppOpen}
          appId={currentApp?.id}
          onToggleParameters={handleToggleParameters}
          onExitToDesktop={handleExitToDesktop}
          isParametersPanelOpen={isParametersPanelOpen}
          >
          {isParametersPanelOpen ? (
            <ParametersPanel
              currentLength={maxHistoryLength}
              onUpdateHistoryLength={handleUpdateHistoryLength}
              onClosePanel={() => setIsParametersPanelOpen(false)}
              isStatefulnessEnabled={isStatefulnessEnabled}
              onSetStatefulness={handleSetStatefulness}
            />
          ) : (
            <GeneratedContent
              htmlContent={generatedHtml}
              onInteract={handleInteraction}
              appContext={currentApp?.id || null}
              isLoading={isLoading}
            />
          )}
        </Window>
      )}

      {/* Persistent Menu Bar at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-12 bg-gray-100/80 border-t border-gray-200 select-none flex gap-4 items-center px-4 text-sm text-gray-700 z-30">
        <VoiceControlButton status={voiceStatus} onClick={handleVoiceControlClick} isApiSupported={isSpeechApiSupported} />
        <CommandBar onCommandSubmit={handleCommandSubmit} />
      </div>
    </div>
  );
};

export default App;
