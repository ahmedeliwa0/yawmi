package com.ahmed.yawmi.data

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import kotlinx.coroutines.tasks.await

/** The account that carries the data between phones. Optional: the app works without it. */
object Auth {
    val auth: FirebaseAuth get() = FirebaseAuth.getInstance()

    fun user(): FirebaseUser? = auth.currentUser

    suspend fun signIn(email: String, pass: String): Result<FirebaseUser> = try {
        Result.success(auth.signInWithEmailAndPassword(email, pass).await().user!!)
    } catch (e: Exception) {
        Result.failure(e)
    }

    suspend fun signUp(email: String, pass: String): Result<FirebaseUser> = try {
        Result.success(auth.createUserWithEmailAndPassword(email, pass).await().user!!)
    } catch (e: Exception) {
        Result.failure(e)
    }

    suspend fun signInWithGoogle(idToken: String): Result<FirebaseUser> = try {
        val cred = GoogleAuthProvider.getCredential(idToken, null)
        Result.success(auth.signInWithCredential(cred).await().user!!)
    } catch (e: Exception) {
        Result.failure(e)
    }

    suspend fun reset(email: String): Result<Unit> = try {
        auth.sendPasswordResetEmail(email).await()
        Result.success(Unit)
    } catch (e: Exception) {
        Result.failure(e)
    }

    fun signOut() {
        auth.signOut()
    }

    fun displayName(): String? = user()?.displayName ?: user()?.email
}
