package com.ahmed.yawmi.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        DayEntity::class, TaskEntity::class, PrayerEntity::class, WirdEntity::class,
        ExpenseEntity::class, HabitEntity::class, HabitLogEntity::class, TripEntity::class,
        SettingsEntity::class, NoteEntity::class, GoalEntity::class, CampEntity::class,
        CampLogEntity::class, ApptEntity::class, MomentEntity::class, CampRunEntity::class
    ],
    version = 9,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun dayDao(): DayDao
    abstract fun taskDao(): TaskDao
    abstract fun prayerDao(): PrayerDao
    abstract fun wirdDao(): WirdDao
    abstract fun expenseDao(): ExpenseDao
    abstract fun habitDao(): HabitDao
    abstract fun habitLogDao(): HabitLogDao
    abstract fun tripDao(): TripDao
    abstract fun settingsDao(): SettingsDao
    abstract fun noteDao(): NoteDao
    abstract fun goalDao(): GoalDao
    abstract fun campDao(): CampDao
    abstract fun campLogDao(): CampLogDao
    abstract fun apptDao(): ApptDao
    abstract fun momentDao(): MomentDao
    abstract fun campRunDao(): CampRunDao

    companion object {
        /** Notes and Glow up goals arrived after the first build; the other tables are untouched. */
        val MIG_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS notes (id TEXT NOT NULL PRIMARY KEY, dayKey TEXT NOT NULL, text TEXT NOT NULL, at TEXT NOT NULL)"
                )
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS goals (id TEXT NOT NULL PRIMARY KEY, text TEXT NOT NULL, start TEXT NOT NULL, deadline TEXT, remindAt TEXT, doneAt TEXT)"
                )
            }
        }

        @Volatile
        private var instance: AppDatabase? = null

        /** Goal steps arrived after the goals table; nothing else changes. */
        val MIG_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE goals ADD COLUMN stepsJson TEXT")
            }
        }

        /** The camp arrived after the goals; two new tables and nothing else changes. */
        val MIG_3_4 = object : Migration(3, 4) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS camp (id INTEGER NOT NULL PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, days INTEGER NOT NULL, remindAt TEXT, goalsJson TEXT)"
                )
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS camp_logs (dayKey TEXT NOT NULL, goalId TEXT NOT NULL, PRIMARY KEY(dayKey, goalId))"
                )
            }
        }

        /** Appointments (المواعيد) arrived after the camp. */
        val MIG_4_5 = object : Migration(4, 5) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS appts (id TEXT NOT NULL PRIMARY KEY, dayKey TEXT NOT NULL, title TEXT NOT NULL, startTime TEXT NOT NULL, endTime TEXT, remindAt TEXT)"
                )
            }
        }

        /** لحظات (photos) arrived after the appointments. */
        val MIG_5_6 = object : Migration(5, 6) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS moments (id TEXT NOT NULL PRIMARY KEY, dayKey TEXT NOT NULL, at TEXT NOT NULL, note TEXT, file TEXT NOT NULL, createdAt INTEGER NOT NULL DEFAULT 0)"
                )
            }
        }

        /** مراجعة اليوم (energy, mood, focus) arrived after لحظات. */
        val MIG_6_7 = object : Migration(6, 7) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE days ADD COLUMN rvE INTEGER")
                db.execSQL("ALTER TABLE days ADD COLUMN rvM INTEGER")
                db.execSQL("ALTER TABLE days ADD COLUMN rvF INTEGER")
            }
        }

        /** A finished camp's numbers, and the camp's big goal, arrived after مراجعة اليوم. */
        val MIG_7_8 = object : Migration(7, 8) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE camp ADD COLUMN big TEXT")
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS camp_runs (id TEXT NOT NULL PRIMARY KEY, name TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL, len INTEGER NOT NULL, days INTEGER NOT NULL, progress INTEGER NOT NULL, big TEXT, goalsJson TEXT, summary TEXT, savedAt INTEGER NOT NULL DEFAULT 0)"
                )
            }
        }

        /** Imported appointments remember which calendar they came from. */
        val MIG_8_9 = object : Migration(8, 9) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE appts ADD COLUMN src TEXT")
            }
        }

        fun get(ctx: Context): AppDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(ctx.applicationContext, AppDatabase::class.java, "yawmi.db")
                .addMigrations(MIG_1_2, MIG_2_3, MIG_3_4, MIG_4_5, MIG_5_6, MIG_6_7, MIG_7_8, MIG_8_9)
                .build()
                .also { instance = it }
        }
    }
}
