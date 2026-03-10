import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import dotenv from 'dotenv';

dotenv.config();

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
const spreadsheetId = process.env.GOOGLE_SHEET_ID;

const auth = new JWT({
  email: serviceAccountEmail,
  key: privateKey,
  scopes: SCOPES,
});

const doc = new GoogleSpreadsheet(spreadsheetId || '', auth);

export async function initSheets() {
  if (!spreadsheetId || !serviceAccountEmail || !privateKey) {
    throw new Error('Google Sheets configuration missing');
  }
  await doc.loadInfo();
  
  // Ensure sheets exist
  const sheets = ['teams', 'staff', 'bookings'];
  for (const sheetName of sheets) {
    let sheet = doc.sheetsByTitle[sheetName];
    if (!sheet) {
      sheet = await doc.addSheet({ title: sheetName });
      if (sheetName === 'teams') {
        await sheet.setHeaderRow(['id', 'name', 'leader', 'assistant']);
        // Seed default teams
        await sheet.addRows([
          { id: '1', name: 'Team A', leader: '-', assistant: '-' },
          { id: '2', name: 'Team B', leader: '-', assistant: '-' },
          { id: '3', name: 'Team C', leader: '-', assistant: '-' },
          { id: '4', name: 'Team D', leader: '-', assistant: '-' },
        ]);
      } else if (sheetName === 'staff') {
        await sheet.setHeaderRow(['id', 'name', 'phone', 'role', 'team_id']);
      } else if (sheetName === 'bookings') {
        await sheet.setHeaderRow(['id', 'customer_name', 'phone', 'location', 'event_date', 'event_time', 'event_type', 'pax', 'package_type', 'price', 'pieces', 'team_id', 'notes', 'status', 'created_at']);
      }
    } else if (sheetName === 'teams') {
      const rows = await sheet.getRows();
      if (rows.length === 0) {
        await sheet.addRows([
          { id: '1', name: 'Team A', leader: '-', assistant: '-' },
          { id: '2', name: 'Team B', leader: '-', assistant: '-' },
          { id: '3', name: 'Team C', leader: '-', assistant: '-' },
          { id: '4', name: 'Team D', leader: '-', assistant: '-' },
        ]);
      }
    }
  }
}

export async function getTeams() {
  const sheet = doc.sheetsByTitle['teams'];
  const rows = await sheet.getRows();
  return rows.map(row => ({
    id: parseInt(row.get('id')),
    name: row.get('name'),
    leader: row.get('leader'),
    assistant: row.get('assistant'),
  }));
}

export async function getStaff() {
  const staffSheet = doc.sheetsByTitle['staff'];
  const teamsSheet = doc.sheetsByTitle['teams'];
  
  const [staffRows, teamRows] = await Promise.all([
    staffSheet.getRows(),
    teamsSheet.getRows()
  ]);

  const teamsMap = Object.fromEntries(teamRows.map(r => [r.get('id'), r.get('name')]));

  return staffRows.map(row => ({
    id: parseInt(row.get('id')),
    name: row.get('name'),
    phone: row.get('phone'),
    role: row.get('role'),
    team_id: parseInt(row.get('team_id')),
    team_name: teamsMap[row.get('team_id')]
  }));
}

export async function addStaff(staff: any) {
  const sheet = doc.sheetsByTitle['staff'];
  const rows = await sheet.getRows();
  const nextId = rows.length > 0 ? Math.max(...rows.map(r => parseInt(r.get('id')))) + 1 : 1;
  
  const newRow = await sheet.addRow({
    id: nextId,
    name: staff.name,
    phone: staff.phone,
    role: staff.role,
    team_id: staff.team_id
  });
  
  return { id: nextId, ...staff };
}

export async function updateStaff(id: string, staff: any) {
  const sheet = doc.sheetsByTitle['staff'];
  const rows = await sheet.getRows();
  const row = rows.find(r => r.get('id') === id);
  if (row) {
    row.assign({
      name: staff.name,
      phone: staff.phone,
      role: staff.role,
      team_id: staff.team_id
    });
    await row.save();
    return true;
  }
  return false;
}

export async function deleteStaff(id: string) {
  const sheet = doc.sheetsByTitle['staff'];
  const rows = await sheet.getRows();
  const row = rows.find(r => r.get('id') === id);
  if (row) {
    await row.delete();
    return true;
  }
  return false;
}

export async function getBookings() {
  const bookingsSheet = doc.sheetsByTitle['bookings'];
  const teamsSheet = doc.sheetsByTitle['teams'];
  
  const [bookingRows, teamRows] = await Promise.all([
    bookingsSheet.getRows(),
    teamsSheet.getRows()
  ]);

  const teamsMap = Object.fromEntries(teamRows.map(r => [r.get('id'), r.get('name')]));

  return bookingRows.map(row => ({
    id: parseInt(row.get('id')),
    customer_name: row.get('customer_name'),
    phone: row.get('phone'),
    location: row.get('location'),
    event_date: row.get('event_date'),
    event_time: row.get('event_time'),
    event_type: row.get('event_type'),
    pax: parseInt(row.get('pax')),
    package_type: row.get('package_type'),
    price: parseFloat(row.get('price')),
    pieces: row.get('pieces') ? parseInt(row.get('pieces')) : null,
    team_id: parseInt(row.get('team_id')),
    team_name: teamsMap[row.get('team_id')],
    notes: row.get('notes'),
    status: row.get('status'),
    created_at: row.get('created_at')
  })).sort((a, b) => {
    const dateA = new Date(`${a.event_date}T${a.event_time}`);
    const dateB = new Date(`${b.event_date}T${b.event_time}`);
    return dateA.getTime() - dateB.getTime();
  });
}

export async function addBooking(booking: any) {
  const sheet = doc.sheetsByTitle['bookings'];
  const rows = await sheet.getRows();
  const nextId = rows.length > 0 ? Math.max(...rows.map(r => parseInt(r.get('id')))) + 1 : 1;
  
  const newBooking = {
    id: nextId,
    ...booking,
    created_at: new Date().toISOString()
  };
  
  await sheet.addRow(newBooking);
  return newBooking;
}

export async function updateBooking(id: string, booking: any) {
  const sheet = doc.sheetsByTitle['bookings'];
  const rows = await sheet.getRows();
  const row = rows.find(r => r.get('id') === id);
  if (row) {
    row.assign(booking);
    await row.save();
    return true;
  }
  return false;
}

export async function deleteBooking(id: string) {
  const sheet = doc.sheetsByTitle['bookings'];
  const rows = await sheet.getRows();
  const row = rows.find(r => r.get('id') === id);
  if (row) {
    await row.delete();
    return true;
  }
  return false;
}

export async function getStats() {
  const bookings = await getBookings();
  
  const monthlyStats: Record<string, { month: string, total_revenue: number, total_bookings: number }> = {};
  const packageStats: Record<string, { package_type: string, count: number, revenue: number }> = {};

  bookings.forEach((b: any) => {
    const month = b.event_date.substring(0, 7); // YYYY-MM
    if (!monthlyStats[month]) {
      monthlyStats[month] = { month, total_revenue: 0, total_bookings: 0 };
    }
    monthlyStats[month].total_revenue += b.price;
    monthlyStats[month].total_bookings += 1;

    if (!packageStats[b.package_type]) {
      packageStats[b.package_type] = { package_type: b.package_type, count: 0, revenue: 0 };
    }
    packageStats[b.package_type].count += 1;
    packageStats[b.package_type].revenue += b.price;
  });

  return { 
    stats: Object.values(monthlyStats).sort((a, b) => a.month.localeCompare(b.month)),
    packageStats: Object.values(packageStats)
  };
}
