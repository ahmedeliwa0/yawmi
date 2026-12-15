package com.ahmed.yawmi.data

import androidx.room.Entity
import androidx.room.PrimaryKey

/** One row per day, for the things that belong to the day itself rather than to a list. */
@Entity(tableName = "days")
data class DayEntity(
    @PrimaryKey val key: String,
    val cash: Double? = null,
    val updatedAt: Long = 0L,
    // مراجعة اليوم: الطاقة والمزاج والتركيز، من ١ لـ ٥
    val rvE: Int? = null,
    val rvM: Int? = null,
    val rvF: Int? = null
)

@Entity(tableName = "tasks")
data class TaskEntity(
    @PrimaryKey val id: String,
    val dayKey: String,
    val text: String,
    val done: Boolean = false,
    val remindAt: String? = null,
    val pos: Int = 0
)

@Entity(tableName = "prayers", primaryKeys = ["dayKey", "name"])
data class PrayerEntity(
    val dayKey: String,
    val name: String,
    val done: Boolean = false
)

@Entity(tableName = "wird", primaryKeys = ["dayKey", "item"])
data class WirdEntity(
    val dayKey: String,
    val item: String,
    val done: Boolean = false
)

@Entity(tableName = "expenses")
data class ExpenseEntity(
    @PrimaryKey val id: String,
    val dayKey: String,
    val cat: String,
    val note: String? = null,
    val amount: Double,
    val at: String
)

@Entity(tableName = "habits")
data class HabitEntity(
    @PrimaryKey val id: String,
    val text: String,
    val quit: Boolean = false,
    val permanent: Boolean = true,
    val start: String? = null,
    val days: Int? = null,
    val remindAt: String? = null,
    val levelsJson: String? = null,
    val createdAt: Long = 0L
)

@Entity(tableName = "habit_logs", primaryKeys = ["habitId", "dayKey"])
data class HabitLogEntity(
    val habitId: String,
    val dayKey: String
)

@Entity(tableName = "trips")
data class TripEntity(
    @PrimaryKey val id: String,
    val dayKey: String,
    val km: Double,
    val minutes: Int,
    val startAt: String,
    val endAt: String,
    val path: String? = null
)

@Entity(tableName = "notes")
data class NoteEntity(
    @PrimaryKey val id: String,
    val dayKey: String,
    val text: String,
    val at: String
)

@Entity(tableName = "goals")
data class GoalEntity(
    @PrimaryKey val id: String,
    val text: String,
    val start: String,
    val deadline: String? = null,
    val remindAt: String? = null,
    val doneAt: String? = null,
    val stepsJson: String? = null
)

@Entity(tableName = "appts")
data class ApptEntity(
    @PrimaryKey val id: String,
    val dayKey: String,
    val title: String,
    val startTime: String,
    val endTime: String? = null,
    val remindAt: String? = null,
    // the imported calendar this appointment came from, so deleting the calendar takes it too
    val src: String? = null
)

@Entity(tableName = "camp")
data class CampEntity(
    @PrimaryKey val id: Int = 1,
    val name: String,
    val start: String,
    val days: Int,
    val remindAt: String? = null,
    val goalsJson: String? = null,
    val big: String? = null
)

@Entity(tableName = "camp_logs", primaryKeys = ["dayKey", "goalId"])
data class CampLogEntity(
    val dayKey: String,
    val goalId: String
)

@Entity(tableName = "settings")
data class SettingsEntity(
    @PrimaryKey val id: Int = 1,
    val prayGoal: Int = 5,
    val taskRate: Int = 80,
    val wirdTimesJson: String = "{}"
)

/** لحظات: a photo with an optional line, kept on the phone and listed per day. */
@Entity(tableName = "moments")
data class MomentEntity(
    @PrimaryKey val id: String,
    val dayKey: String,
    val at: String,
    val note: String? = null,
    val file: String,
    val createdAt: Long = 0L
)

/** A camp that ended: its numbers are kept so the history card can show them. */
@Entity(tableName = "camp_runs")
data class CampRunEntity(
    @PrimaryKey val id: String,
    val name: String,
    val start: String,
    val end: String,
    val len: Int,
    val days: Int,
    val progress: Int,
    val big: String? = null,
    val goalsJson: String? = null,
    val summary: String? = null,
    val savedAt: Long = 0L
)
