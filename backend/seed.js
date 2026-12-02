
const db = require("./config/database");
const bcrypt = require("bcryptjs");

async function seedDatabase() {
    try {
        console.log("Memulai pengisian data STRYNA...");

        // 1. DATA JENIS LAPANGAN
        const jenisLapangan = [
            ["Sepak Bola", "Lapangan sepak bola"],
            ["Mini Soccer", "Lapangan mini soccer"],
            ["Futsal", "Lapangan futsal"],
            ["Voli", "Lapangan bola voli"],
            ["Tennis", "Lapangan tennis"],
            ["Padel", "Lapangan padel"],
            ["Badminton", "Lapangan badminton"]
        ];

        for (const [nama, deskripsi] of jenisLapangan) {
            await db.execute(
                `INSERT IGNORE INTO jenis_lapangan (nama, deskripsi)
                 VALUES (?, ?)`,
                [nama, deskripsi]
            );
        }

        console.log("Data jenis lapangan berhasil disiapkan.");

        // 2. DATA AKUN DUMMY
        const akun = [
            {
                nama: "Admin STRYNA",
                username: "admin",
                password: "Admin123",
                role: "admin",
                email: "admin@stryna.test"
            },
            {
                nama: "Petugas STRYNA",
                username: "petugas",
                password: "Petugas123",
                role: "petugas",
                email: "petugas@stryna.test"
            },
            {
                nama: "Penyewa Satu",
                username: "penyewa1",
                password: "Penyewa123",
                role: "penyewa",
                email: "penyewa1@stryna.test"
            },
            {
                nama: "Penyewa Dua",
                username: "penyewa2",
                password: "Penyewa123",
                role: "penyewa",
                email: "penyewa2@stryna.test"
            }
        ];

        for (const user of akun) {
            const [existing] = await db.execute(
                "SELECT id FROM users WHERE username = ?",
                [user.username]
            );

            if (existing.length === 0) {
                const hashedPassword = await bcrypt.hash(
                    user.password,
                    10
                );

                await db.execute(
                    `INSERT INTO users
                    (nama, username, password, role, email)
                    VALUES (?, ?, ?, ?, ?)`,
                    [
                        user.nama,
                        user.username,
                        hashedPassword,
                        user.role,
                        user.email
                    ]
                );
            }
        }

        console.log("Akun dummy berhasil disiapkan.");

        // 3. DATA LAPANGAN DUMMY
        const daftarLapangan = [
            {
                nama: "STRYNA Futsal Arena",
                jenis: "Futsal",
                deskripsi: "Lapangan futsal indoor"
            },
            {
                nama: "STRYNA Badminton Court",
                jenis: "Badminton",
                deskripsi: "Lapangan badminton indoor"
            },
            {
                nama: "STRYNA Mini Soccer",
                jenis: "Mini Soccer",
                deskripsi: "Lapangan mini soccer outdoor"
            },
            {
                nama: "STRYNA Voli Court",
                jenis: "Voli",
                deskripsi: "Lapangan bola voli indoor"
            },
            {
                nama: "STRYNA Tennis Court",
                jenis: "Tennis",
                deskripsi: "Lapangan tennis outdoor"
            },
            {
                nama: "STRYNA Padel Court",
                jenis: "Padel",
                deskripsi: "Lapangan padel indoor"
            },
            {
                nama: "STRYNA Sepak Bola Arena",
                jenis: "Sepak Bola",
                deskripsi: "Lapangan sepak bola outdoor"
            }
        ];

        for (const lapangan of daftarLapangan) {
            await db.execute(
                `INSERT INTO lapangan
                (nama, jenis_id, jam_buka, jam_tutup,
                 jam_mulai_lampu, status, deskripsi)
                SELECT ?, id, '08:00:00', '23:00:00',
                       '17:00:00', 'aktif', ?
                FROM jenis_lapangan
                WHERE nama = ?
                AND NOT EXISTS (
                    SELECT 1 FROM lapangan WHERE nama = ?
                )`,
                [
                    lapangan.nama,
                    lapangan.deskripsi,
                    lapangan.jenis,
                    lapangan.nama
                ]
            );
        }

        console.log("Data lapangan berhasil disiapkan.");

        // 4. DATA TARIF DUMMY
        const [lapanganList] = await db.execute(
            "SELECT id, nama FROM lapangan"
        );

        for (const lapangan of lapanganList) {
            const tarif = [
                ["weekday", 0, 100000],
                ["weekday", 1, 130000],
                ["weekend", 0, 125000],
                ["weekend", 1, 155000]
            ];

            for (const [tipeHari, pakaiLampu, harga] of tarif) {
                await db.execute(
                    `INSERT IGNORE INTO tarif
                    (lapangan_id, tipe_hari, pakai_lampu, harga_per_jam)
                    VALUES (?, ?, ?, ?)`,
                    [lapangan.id, tipeHari, pakaiLampu, harga]
                );
            }
        }

        console.log("Data tarif berhasil disiapkan.");
        console.log("Seed STRYNA berhasil!");

    } catch (error) {
        console.error("Seed gagal:", error.message);
        process.exitCode = 1;
    } finally {
        await db.end();
    }
}

seedDatabase();
