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
        SettingsEntity::class, NoteEntity::class, GoalEntity::class
    ],
    version = 3,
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

        fun get(ctx: Context): AppDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(ctx.applicationContext, AppDatabase::class.java, "yawmi.db")
                .addMigrations(MIG_1_2, MIG_2_3)
                .build()
                .also { instance = it }
        }
    }
}
