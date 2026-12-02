import { jsPDF } from 'jspdf'

export interface ReceiptPdfData {
  kode_booking: string
  nama_penyewa: string
  lapangan_nama: string
  jenis_lapangan?: string | null
  tanggal: string
  jam_mulai: string
  jam_selesai: string
  durasi_jam: number | string
  total_biaya: number | string
  status: string
}

export function formatRupiahPlain(value: number | string) {
  return `Rp ${Number(value || 0).toLocaleString('id-ID')}`
}

const statusLabels: Record<string, string> = {
  menunggu_pembayaran: 'Menunggu pembayaran',
  dibayar: 'Dikonfirmasi',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
}

/** Buat file PDF asli dari data bukti booking (nilai tambahan soal). */
export function downloadReceiptPdf(data: ReceiptPdfData) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const left = 48

  doc.setFillColor(46, 23, 39)
  doc.rect(0, 0, pageWidth, 92, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.text('STRYNA', left, 46)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('Bukti Booking - Strong, Youth, Arena', left, 68)

  doc.setTextColor(48, 35, 44)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text(data.kode_booking, left, 132)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(141, 132, 138)
  doc.text(`Status: ${statusLabels[data.status] || data.status}`, left, 152)

  const rows: Array<[string, string]> = [
    ['Penyewa', data.nama_penyewa || '-'],
    ['Lapangan', `${data.lapangan_nama}${data.jenis_lapangan ? ` - ${data.jenis_lapangan}` : ''}`],
    ['Tanggal bermain', String(data.tanggal).slice(0, 10)],
    ['Waktu bermain', `${String(data.jam_mulai).slice(0, 5)} - ${String(data.jam_selesai).slice(0, 5)} WIB`],
    ['Durasi', `${data.durasi_jam} jam`],
  ]

  let y = 196
  doc.setFontSize(11)
  for (const [label, value] of rows) {
    doc.setTextColor(141, 132, 138)
    doc.text(label, left, y)
    doc.setTextColor(48, 35, 44)
    doc.setFont('helvetica', 'bold')
    doc.text(value, left + 160, y)
    doc.setFont('helvetica', 'normal')
    doc.line(left, y + 8, pageWidth - left, y + 8)
    y += 32
  }

  doc.setFillColor(250, 246, 249)
  doc.roundedRect(left, y + 8, pageWidth - left * 2, 52, 6, 6, 'F')
  doc.setTextColor(141, 132, 138)
  doc.setFontSize(10)
  doc.text('Total biaya', left + 16, y + 30)
  doc.setTextColor(46, 23, 39)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(formatRupiahPlain(data.total_biaya), pageWidth - left - 16, y + 32, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(141, 132, 138)
  doc.text('Bukti ini diterbitkan oleh sistem STRYNA. Pembayaran diverifikasi oleh petugas.', left, 790)
  doc.text(`Dicetak: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date())}`, left, 806)

  doc.save(`bukti-booking-${data.kode_booking}.pdf`)
}
