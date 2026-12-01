// js/voice.js - voice typing: speak and the words appear in a text box (speech to text)
//
// It uses the Web Speech API that is built into the browser, so it is free and needs no server.
// It works in Chrome, Edge and Safari. Firefox does not have it, so there we hide the button.
// The page must be on https:// or localhost, and the user must allow the microphone.
//
//   setUpVoiceTyping({ button, label, language, status, textBox })

function setUpVoiceTyping({ button, label, language, status, textBox }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!Recognition) {
    button.hidden = true;
    language.hidden = true;
    status.textContent = 'Voice typing works in Chrome, Edge and Safari.';
    return;
  }

  // Start in Arabic if the browser is set to Arabic
  if (navigator.language.startsWith('ar')) language.value = 'ar-EG';

  let recognition = null; // not null while we are listening

  function setListening(listening) {
    button.classList.toggle('listening', listening);
    button.setAttribute('aria-pressed', String(listening));
    label.textContent = listening ? 'Stop' : 'Speak';
    language.disabled = listening;
  }

  function start() {
    recognition = new Recognition();
    recognition.lang = language.value; // 'en-US' or 'ar-EG'
    recognition.continuous = true;     // keep listening until "Stop"
    recognition.interimResults = true; // show words while the user is still speaking

    // What was in the box before we started; new words are added after it
    const before = textBox.value.trim();
    let finished = ''; // sentences the browser is sure about

    recognition.onresult = (event) => {
      let unsure = ''; // words that may still change
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const words = event.results[i][0].transcript;
        if (event.results[i].isFinal) finished += words.trim() + ' ';
        else unsure += words;
      }
      textBox.value = [before, (finished + unsure).trim()].filter(Boolean).join(' ');
    };

    recognition.onerror = (event) => {
      const messages = {
        'not-allowed': 'Allow the microphone in the browser to use voice typing.',
        'service-not-allowed': 'Allow the microphone in the browser to use voice typing.',
        'no-speech': 'No speech heard. Try again closer to the microphone.',
        'audio-capture': 'No microphone was found.',
        network: 'Voice typing needs an internet connection.',
      };
      status.textContent = messages[event.error] || 'Voice typing stopped (' + event.error + ').';
    };

    recognition.onend = () => {
      recognition = null;
      setListening(false);
      if (status.textContent === 'Listening...') status.textContent = '';
    };

    recognition.start();
    setListening(true);
    status.textContent = 'Listening...';
  }

  button.addEventListener('click', () => {
    if (recognition) recognition.stop(); // second click = stop
    else start();
  });
}
