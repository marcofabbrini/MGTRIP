import { getAccessToken } from './firebase';
import { Trip, TripElement } from '../types';

export const exportToGoogleCalendar = async (trip: Trip, items: TripElement[]) => {
  const token = await getAccessToken();
  if (!token) throw new Error('Google access token not available. Please sign in again.');

  const events = items.filter(item => item.date || item.departureTime).map(item => {
    // Basic conversion to a 1 hour event since we only have date/time
    let start = new Date((item.date || item.departureTime)!);
    let end = new Date(start.getTime() + 60 * 60 * 1000);
    
    return {
      summary: `[Trip] ${item.title}`,
      description: item.notes || `Type: ${item.type}`,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
      location: item.address || ''
    };
  });

  let successCount = 0;
  for (const event of events) {
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(event)
    });
    if (!res.ok) {
      console.error('Failed to create event', await res.text());
    } else {
      successCount++;
    }
  }
  return successCount;
};

export const exportToGoogleSheets = async (trip: Trip, items: TripElement[]) => {
  const token = await getAccessToken();
  if (!token) throw new Error('Google access token not available. Please sign in again.');

  // Create new spreadsheet
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: `Spese Viaggio: ${trip.title}`
      }
    })
  });

  if (!createRes.ok) {
    throw new Error('Failed to create spreadsheet: ' + await createRes.text());
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;

  // Prepare data (row headers)
  const rows: any[][] = [
    ['Titolo', 'Tipo', 'Costo (€)', 'Data', 'Note']
  ];
  
  let totalCost = 0;

  for (const item of items) {
    if (item.cost) {
      totalCost += item.cost;
    }
    
    rows.push([
      item.title,
      item.type,
      item.cost || 0,
      item.date ? new Date(item.date).toLocaleDateString() : '',
      item.notes || ''
    ]);
  }

  // Add total row
  rows.push(['', '', '', '', '']);
  rows.push(['Totale', '', totalCost, '', '']);

  // Write data to the spreadsheet
  const writeRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:E${rows.length}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range: `A1:E${rows.length}`,
      majorDimension: 'ROWS',
      values: rows
    })
  });

  if (!writeRes.ok) {
    throw new Error('Failed to write data to spreadsheet: ' + await writeRes.text());
  }

  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
};
