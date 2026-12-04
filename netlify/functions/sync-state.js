exports.handler = async function(event) {
  const binId = process.env.JSONBIN_BIN_ID;
  const masterKey = process.env.JSONBIN_MASTER_KEY;

  if (!binId || !masterKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'JSONBIN_BIN_ID oder JSONBIN_MASTER_KEY fehlt in Netlify.' })
    };
  }

  const url = `https://api.jsonbin.io/v3/b/${binId}`;
  const headers = {
    'Content-Type': 'application/json',
    'X-Master-Key': masterKey
  };

  try {
    if (event.httpMethod === 'GET') {
      const res = await fetch(`${url}/latest`, { method: 'GET', headers });
      const data = await res.json();
      if (!res.ok) {
        return { statusCode: res.status, body: JSON.stringify({ error: 'Fehler beim Laden', details: data }) };
      }
      return {
        statusCode: 200,
        body: JSON.stringify(data.record || { coins: 50, wishes: [], history: {} })
      };
    }

    if (event.httpMethod === 'POST') {
      const incoming = JSON.parse(event.body || '{}');
      const payload = {
        coins: typeof incoming.coins === 'number' ? incoming.coins : 50,
        wishes: Array.isArray(incoming.wishes) ? incoming.wishes : [],
        history: incoming.history && typeof incoming.history === 'object' ? incoming.history : {}
      };

      const res = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        return { statusCode: res.status, body: JSON.stringify({ error: 'Fehler beim Speichern', details: data }) };
      }
      return {
        statusCode: 200,
        body: JSON.stringify(payload)
      };
    }

    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: `Sync-Fehler: ${err.message}` }) };
  }
};
