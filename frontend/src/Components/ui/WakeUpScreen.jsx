import React, { useState, useEffect, useRef } from 'react';
import './WakeUpScreen.css';

const backendUrl = import.meta.env.VITE_BACKEND_URL;

// How long before showing skip button (seconds)
const SKIP_THRESHOLD = 60;
// How long before showing the "server might be down" error state
const ERROR_THRESHOLD = 120;

function WakeUpScreen({ onReady }) {
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const [fadeOut, setFadeOut] = useState(false);
    const [showSkip, setShowSkip] = useState(false);
    const [showError, setShowError] = useState(false);
    const pollRef = useRef(null);

    // Timer
    useEffect(() => {
        const timer = setInterval(() => {
            setElapsedSeconds(prev => {
                const next = prev + 1;
                if (next >= SKIP_THRESHOLD) setShowSkip(true);
                if (next >= ERROR_THRESHOLD) setShowError(true);
                return next;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Poll health endpoint
    useEffect(() => {
        let cancelled = false;

        const checkHealth = async () => {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 8000);

                const res = await fetch(`${backendUrl}/health`, {
                    signal: controller.signal,
                });
                clearTimeout(timeoutId);

                if (res.ok && !cancelled) {
                    setIsReady(true);
                    if (pollRef.current) clearInterval(pollRef.current);

                    setTimeout(() => {
                        setFadeOut(true);
                        setTimeout(() => {
                            onReady();
                        }, 400); // quick fade
                    }, 400);
                }
            } catch (e) {
                // Backend not ready yet, will retry
            }
        };

        checkHealth();

        pollRef.current = setInterval(() => {
            if (!cancelled) checkHealth();
        }, 3000);

        return () => {
            cancelled = true;
            if (pollRef.current) clearInterval(pollRef.current);
        };
    }, [onReady]);

    const handleSkip = () => {
        setFadeOut(true);
        setTimeout(() => {
            onReady();
        }, 400);
    };

    const handleRetry = () => {
        setElapsedSeconds(0);
        setShowSkip(false);
        setShowError(false);
        setIsReady(false);
        setFadeOut(false);
    };

    const getWaitMessage = () => {
        if (showError) return "Server might be unavailable.";
        if (elapsedSeconds > 30) return "Still warming up...";
        if (elapsedSeconds > 10) return "Connecting to database...";
        return "Waking up server...";
    };

    return (
        <div className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-zinc-900 transition-opacity duration-500 ${fadeOut ? 'opacity-0' : 'opacity-100'}`}>

            <div className="flex flex-col items-center max-w-sm w-full p-8 text-center">

                {/* Simple minimal spinner */}
                {!showError && !isReady && (
                    <div className="w-8 h-8 rounded-full border-2 border-zinc-700 border-t-zinc-300 animate-spin mb-6"></div>
                )}

                {isReady && !showError && (
                    <div className="text-2xl mb-6">✓</div>
                )}

                {showError && (
                    <div className="text-2xl mb-6">⚠️</div>
                )}

                <h1 className="text-white text-xl font-semibold mb-2">
                    {isReady ? "Server is ready" : getWaitMessage()}
                </h1>

                <p className="text-zinc-400 text-sm mb-8">
                    Free-tier hosting sleeps after inactivity.
                    <br />This usually takes up to 60 seconds.
                </p>

                {/* Timer Box */}
                {!isReady && !showError && (
                    <div className="bg-zinc-800/50 border border-zinc-700 rounded-lg px-6 py-3 flex flex-col items-center w-full">
                        <span className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Elapsed Time</span>
                        <span className="text-zinc-200 font-mono text-lg">{elapsedSeconds}s</span>
                    </div>
                )}

                {/* Error / Buttons */}
                {showError && !isReady && (
                    <div className="flex flex-col w-full gap-3 mt-4">
                        <button
                            onClick={handleRetry}
                            className="w-full bg-zinc-200 text-zinc-900 font-medium py-2 rounded transition-colors hover:bg-white"
                        >
                            Retry Connection
                        </button>
                        <button
                            onClick={handleSkip}
                            className="w-full bg-transparent border border-zinc-700 text-zinc-300 font-medium py-2 rounded transition-colors hover:bg-zinc-800"
                        >
                            Enter App Anyway
                        </button>
                    </div>
                )}

                {/* Skip Button */}
                {showSkip && !showError && !isReady && (
                    <div className="mt-8 animate-fade-in w-full">
                        <button
                            onClick={handleSkip}
                            className="w-full bg-transparent border border-zinc-700 text-zinc-400 text-sm py-2 rounded transition-colors hover:text-zinc-200 hover:border-zinc-500"
                        >
                            Skip Waiting →
                        </button>
                    </div>
                )}
            </div>

        </div>
    );
}

export default WakeUpScreen;
