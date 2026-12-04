exports.handler = async function(event, context) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const subject = body.subject || 'Allgemein';
    const mode = body.mode || 'Standard';
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return { statusCode: 500, body: JSON.stringify({ error: 'GROQ_API_KEY ist in Netlify nicht hinterlegt!' }) };
    }

    let subjectInstructions = "";

    if (subject === 'deutsch') {
      if (mode === 'rechtschreibung') {
        subjectInstructions = `
        Fach: Deutsch – Rechtschreibung, Niveau 4. Klasse Grundschule (anspruchsvoll, Vorbereitung auf das Gymnasium).
        - Stelle knifflige, aber faire Fragen zu Rechtschreibregeln und typischen Stolperfallen (z. B. das/dass, seit/seid, Dehnung/Schärfung, Groß-/Kleinschreibung bei Nominalisierungen).
        - WICHTIG: Nenne das gesuchte Zielwort NIEMALS im Klartext in der Frage! Nutze Lückensätze (mit '___') oder gezielte Regel-/Fallfragen.`;
      } else {
        subjectInstructions = `
        Fach: Deutsch – Grammatik, Niveau 4. Klasse Grundschule (anspruchsvoll, aber fair, Vorbereitung auf das Gymnasium).
        - Stelle klare, altersgerechte Fragen zu den 4 Fällen (Nominativ, Genitiv, Dativ, Akkusativ), Zeitformen (Präsens, Präteritum, Perfekt, Futur), Wortarten und Satzgliedern.
        - WICHTIG: Vermeide überzogene Fachbegriffe aus höheren Klassenstufen und verrate die Lösung nicht in der Frage.`;
      }
    } else if (subject === 'englisch') {
      if (mode === 'phrases') {
        subjectInstructions = `
        Fach: Englisch – Sätze mit Lücken, Niveau Grundschule (spielerisch, klar und motivierend).
        - Der Satz mit der Lücke ('___') MUSS vollständig auf ENGLISCH geschrieben sein (z. B. "The rabbit runs ____." oder "I have got ____ apples.").
        - Alle 4 Antwortoptionen in 'options' MÜSSEN auf ENGLISCH sein.
        - Mische NIEMALS einen deutschen Satz mit einer Lücke für ein englisches Wort (kein "Der Hase läuft ____." mit englischer Lösung).`;
      } else {
        subjectInstructions = `
        Fach: Englisch – Wortschatz, Niveau Grundschule (spielerisch, klar und motivierend).
        - Frage grundlegende englische Vokabeln aus dem Alltag der Grundschule ab (z. B. Farben, Zahlen, Tiere, Schule, Essen, Familie, Wetter).
        - Formuliere klare Übersetzungsfragen (Deutsch -> Englisch oder Englisch -> Deutsch) ohne deutsche Lückensätze mit englischer Lösung.`;
      }
    } else if (subject === 'turkisch') {
      if (mode === 'grammatik') {
        subjectInstructions = `
        Fach: Türkisch – Alltagssätze, Niveau Grundschule (spielerisch und kindgerecht).
        - Verwende einfache, kindgerechte türkische Alltagssätze (z. B. Begrüßung, Befinden, Vorstellung, Schule, Zuhause).
        - Wenn du einen Lückensatz ('___') nutzt, MUSS der Satz mit der Lücke auf TÜRKISCH stehen und alle 4 Antwortoptionen in 'options' MÜSSEN auf TÜRKISCH sein.
        - Mische NIEMALS einen deutschen Satz mit einer Lücke für ein türkisches Wort.`;
      } else {
        subjectInstructions = `
        Fach: Türkisch – Wortschatz, Niveau Grundschule (spielerisch und kindgerecht).
        - Frage kinderfreundliche türkische Grundwörter ab (z. B. Tiere, Essen, Farben, Zahlen, Familie, Gegenstände im Alltag) mit klarer deutscher Fragestellung.
        - Mische NIEMALS einen deutschen Satz mit einer Lücke für ein türkisches Wort, sondern stelle direkte Vokabel-/Übersetzungsfragen.`;
      }
    } else if (subject === 'sachkunde') {
      if (mode === 'geografie') {
        subjectInstructions = `
        Fach: Sachkunde – Geografie, Niveau 4. Klasse Grundschule (anspruchsvoll, Vorbereitung auf das Gymnasium).
        - Stelle REINE, SACHLICHE Geografie-Wissensfragen (keine Deutsch-/Sprachrätsel, keine Wortspiele, keine Grammatikfragen).
        - Themen: Bundesländer und Landeshauptstädte Deutschlands, große deutsche Flüsse und Gebirge, Nachbarländer Deutschlands, Hauptstädte in Europa, Kontinente, Weltmeere, Himmelsrichtungen und Kartenkunde.
        - WICHTIG: Verrate die Antwort nicht bereits in der Frage.`;
      } else {
        subjectInstructions = `
        Fach: Sachkunde – Natur, Niveau 4. Klasse Grundschule (anspruchsvoll, Vorbereitung auf das Gymnasium).
        - Stelle REINE, SACHLICHE Natur- und Sachunterrichtsfragen (keine Deutsch-/Sprachrätsel).
        - Themen: Tiere und ihre Anpassungen/Lebensräume, Pflanzen und Bäume, Wasserkreislauf, Wetter und Jahreszeiten, Sonnensystem/Planeten, menschlicher Körper und Gesundheit, Umwelt/Nachhaltigkeit.
        - WICHTIG: Verrate die Antwort nicht bereits in der Frage.`;
      }
    } else {
      subjectInstructions = `Fach: ${subject} (${mode}), Niveau 4. Klasse Grundschule.`;
    }

    const randomSeed = Math.floor(Math.random() * 100000);
    const promptText = `Erstelle genau 10 hochwertige Multiple-Choice-Fragen.
    ${subjectInstructions}
    Pflichtregeln für alle Fragen:
    1. Alle 4 Antwortoptionen in 'options' müssen absolut unterschiedlich sein (keine doppelten Einträge).
    2. Falsche Antwortoptionen müssen plausibel zum Thema passen, aber eindeutig falsch sein.
    3. Formuliere jede Frage klar, präzise und ohne unnötiges Drumherum.
    Seed: ${randomSeed}.
    Antworte AUSSCHLIESSLICH als gültiges JSON-Array im Format: [{"q":"Frage?","options":["Richtige Antwort","Falsche Antwort 1","Falsche Antwort 2","Falsche Antwort 3"],"a":0}] - die richtige Antwort steht immer an Index 0. Kein anderer Text, nur das reine JSON.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [{ role: "user", content: promptText }],
        temperature: 0.7
      })
    });

    const responseText = await response.text();
    if (!response.ok) {
      return { statusCode: response.status, body: JSON.stringify({ error: `Groq-Fehler (${response.status}): ${responseText}` }) };
    }

    let data = JSON.parse(responseText);
    let content = data.choices[0].message.content;
    let cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
    let parsed = JSON.parse(cleaned);

    return {
      statusCode: 200,
      body: JSON.stringify(parsed)
    };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: `Server-Fehler: ${error.message}` }) };
  }
};
