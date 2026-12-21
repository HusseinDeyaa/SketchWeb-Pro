package com.example.ui

import android.graphics.Color as AndroidColor
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.BuildConfig
import com.example.R
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

data class SplashThemePalette(
    val key: String,
    val background: Color,
    val backgroundInt: Int,
    val surface: Color,
    val glow: Color,
    val accent: Color,
    val accentSoft: Color,
    val title: Color,
    val muted: Color,
    val divider: Color
)

fun splashPaletteForTheme(themeKey: String): SplashThemePalette = when (themeKey.trim().lowercase()) {
    "warm" -> SplashThemePalette(
        key = "warm",
        background = Color(0xFF171210),
        backgroundInt = AndroidColor.parseColor("#171210"),
        surface = Color(0xFF231B18),
        glow = Color(0xFF3E271B),
        accent = Color(0xFFF4B896),
        accentSoft = Color(0xFFFBD8C3),
        title = Color(0xFFF5EDE9),
        muted = Color(0xFFB09E95),
        divider = Color(0xFF3F312B)
    )
    "emerald" -> SplashThemePalette(
        key = "emerald",
        background = Color(0xFF0D1512),
        backgroundInt = AndroidColor.parseColor("#0D1512"),
        surface = Color(0xFF15211C),
        glow = Color(0xFF133829),
        accent = Color(0xFF6EE7B7),
        accentSoft = Color(0xFFA7F3D0),
        title = Color(0xFFECFDF5),
        muted = Color(0xFF86B6A3),
        divider = Color(0xFF2C443A)
    )
    else -> SplashThemePalette(
        key = "oled",
        background = Color(0xFF0B0C10),
        backgroundInt = AndroidColor.parseColor("#0B0C10"),
        surface = Color(0xFF14171F),
        glow = Color(0xFF162542),
        accent = Color(0xFF60A5FA),
        accentSoft = Color(0xFF93C5FD),
        title = Color(0xFFF1F5F9),
        muted = Color(0xFF94A3B8),
        divider = Color(0xFF2A3140)
    )
}

@Composable
fun SplashScreen(
    themeKey: String,
    onFinished: () -> Unit,
    modifier: Modifier = Modifier
) {
    val palette = remember(themeKey) { splashPaletteForTheme(themeKey) }

    val logoScale = remember { Animatable(0.62f) }
    val logoAlpha = remember { Animatable(0f) }
    val ringProgress = remember { Animatable(0f) }
    val sheenOffset = remember { Animatable(-1.4f) }
    val titleAlpha = remember { Animatable(0f) }
    val titleShift = remember { Animatable(22f) }
    val versionAlpha = remember { Animatable(0f) }
    val versionShift = remember { Animatable(14f) }
    val barProgress = remember { Animatable(0f) }

    val exitProgress = remember { Animatable(0f) }

    val infiniteTransition = rememberInfiniteTransition(label = "splash_orbit")
    val orbitAngle by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 12000, easing = LinearEasing)
        ),
        label = "orbit_angle"
    )
    val glowPulse by infiniteTransition.animateFloat(
        initialValue = 0.88f,
        targetValue = 1.12f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2600, easing = FastOutSlowInEasing),
            repeatMode = androidx.compose.animation.core.RepeatMode.Reverse
        ),
        label = "glow_pulse"
    )

    LaunchedEffect(Unit) {
        launch {
            logoAlpha.animateTo(1f, tween(durationMillis = 360, easing = FastOutSlowInEasing))
        }
        launch {
            logoScale.animateTo(
                targetValue = 1f,
                animationSpec = spring(
                    dampingRatio = 0.62f,
                    stiffness = Spring.StiffnessLow
                )
            )
        }
        launch {
            ringProgress.animateTo(1f, tween(durationMillis = 700, easing = FastOutSlowInEasing))
        }
        launch {
            delay(220)
            launch { titleAlpha.animateTo(1f, tween(durationMillis = 420, easing = FastOutSlowInEasing)) }
            launch { titleShift.animateTo(0f, tween(durationMillis = 460, easing = FastOutSlowInEasing)) }
        }
        launch {
            delay(360)
            launch { versionAlpha.animateTo(1f, tween(durationMillis = 380, easing = FastOutSlowInEasing)) }
            launch { versionShift.animateTo(0f, tween(durationMillis = 420, easing = FastOutSlowInEasing)) }
        }
        launch {
            delay(430)
            sheenOffset.animateTo(1.6f, tween(durationMillis = 760, easing = FastOutSlowInEasing))
        }
        launch {
            delay(120)
            barProgress.animateTo(1f, tween(durationMillis = 1350, easing = FastOutSlowInEasing))
        }

        delay(1600)
        exitProgress.animateTo(
            targetValue = 1f,
            animationSpec = tween(durationMillis = 420, easing = FastOutSlowInEasing)
        )
        onFinished()
    }

    val containerAlpha = 1f - exitProgress.value
    val heroScale = 1f + (exitProgress.value * 0.10f)
    val ringExitScale = 1f + (exitProgress.value * 0.55f)
    val versionLabel = remember { "v${BuildConfig.VERSION_NAME}" }

    Box(
        modifier = modifier
            .fillMaxSize()
            .graphicsLayer { alpha = containerAlpha }
            .background(palette.background)
            .testTag("app_splash_screen"),
        contentAlignment = Alignment.Center
    ) {
        // Subtle radial ambient aura tinted by the selected Settings theme
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                    scaleX = glowPulse * ringExitScale
                    scaleY = glowPulse * ringExitScale
                }
        ) {
            val radius = size.minDimension * 0.62f
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(
                        palette.accent.copy(alpha = 0.22f),
                        palette.glow.copy(alpha = 0.34f),
                        Color.Transparent
                    ),
                    center = center,
                    radius = radius
                ),
                radius = radius,
                center = center
            )
        }

        // Precision orbital arcs framing the center emblem
        Canvas(
            modifier = Modifier
                .size(220.dp)
                .graphicsLayer {
                    alpha = ringProgress.value * (1f - exitProgress.value * 0.6f)
                    scaleX = (0.72f + 0.28f * ringProgress.value) * ringExitScale
                    scaleY = (0.72f + 0.28f * ringProgress.value) * ringExitScale
                }
        ) {
            val strokeThin = 1.4.dp.toPx()
            val strokeAccent = 2.6.dp.toPx()
            val outerInset = 6.dp.toPx()
            val innerInset = 24.dp.toPx()

            // Subtle base circle
            drawCircle(
                color = palette.divider.copy(alpha = 0.5f),
                radius = (size.minDimension / 2f) - outerInset,
                style = Stroke(width = strokeThin)
            )

            // Rotating outer highlight arcs
            rotate(degrees = orbitAngle) {
                val outerRectSize = Size(
                    width = size.width - outerInset * 2f,
                    height = size.height - outerInset * 2f
                )
                drawArc(
                    color = palette.accent.copy(alpha = 0.72f),
                    startAngle = -68f,
                    sweepAngle = 54f,
                    useCenter = false,
                    topLeft = Offset(outerInset, outerInset),
                    size = outerRectSize,
                    style = Stroke(width = strokeAccent, cap = StrokeCap.Round)
                )
                drawArc(
                    color = palette.accentSoft.copy(alpha = 0.35f),
                    startAngle = 112f,
                    sweepAngle = 44f,
                    useCenter = false,
                    topLeft = Offset(outerInset, outerInset),
                    size = outerRectSize,
                    style = Stroke(width = strokeAccent, cap = StrokeCap.Round)
                )
            }

            // Counter-rotating inner delicate arc
            rotate(degrees = -orbitAngle * 1.35f) {
                val innerRectSize = Size(
                    width = size.width - innerInset * 2f,
                    height = size.height - innerInset * 2f
                )
                drawArc(
                    color = palette.accent.copy(alpha = 0.26f),
                    startAngle = 20f,
                    sweepAngle = 92f,
                    useCenter = false,
                    topLeft = Offset(innerInset, innerInset),
                    size = innerRectSize,
                    style = Stroke(width = strokeThin, cap = StrokeCap.Round)
                )
            }
        }

        // Centered brand stack: Logo -> App Name -> Version directly below
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier
                .padding(horizontal = 32.dp)
                .graphicsLayer {
                    scaleX = heroScale
                    scaleY = heroScale
                }
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .scale(logoScale.value)
                    .alpha(logoAlpha.value)
            ) {
                // Soft glow halo directly behind the emblem
                Box(
                    modifier = Modifier
                        .size(124.dp)
                        .clip(RoundedCornerShape(32.dp))
                        .background(
                            Brush.radialGradient(
                                colors = listOf(
                                    palette.accent.copy(alpha = 0.28f),
                                    Color.Transparent
                                )
                            )
                        )
                )

                val logoShape = RoundedCornerShape(28.dp)
                Box(
                    modifier = Modifier
                        .size(108.dp)
                        .shadow(
                            elevation = 20.dp,
                            shape = logoShape,
                            ambientColor = palette.accent,
                            spotColor = palette.accent
                        )
                        .clip(logoShape)
                        .border(
                            width = 1.25.dp,
                            brush = Brush.linearGradient(
                                colors = listOf(
                                    palette.accentSoft.copy(alpha = 0.72f),
                                    palette.divider.copy(alpha = 0.45f),
                                    palette.accent.copy(alpha = 0.55f)
                                )
                            ),
                            shape = logoShape
                        )
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_launcher_logo),
                        contentDescription = stringResource(R.string.app_name),
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )

                    // Diagonal shimmer sweep across logo
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val bandX = size.width * sheenOffset.value
                        val bandWidth = size.width * 0.42f
                        drawRect(
                            brush = Brush.linearGradient(
                                colors = listOf(
                                    Color.Transparent,
                                    Color.White.copy(alpha = 0.26f),
                                    Color.Transparent
                                ),
                                start = Offset(bandX - bandWidth, 0f),
                                end = Offset(bandX + bandWidth, size.height)
                            )
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(28.dp))

            Text(
                text = stringResource(R.string.app_name),
                color = palette.title,
                fontSize = 27.sp,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 0.6.sp,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .alpha(titleAlpha.value)
                    .offset(y = titleShift.value.dp)
                    .testTag("splash_app_name")
            )

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
                modifier = Modifier
                    .alpha(versionAlpha.value)
                    .offset(y = versionShift.value.dp)
                    .testTag("splash_app_version")
            ) {
                Box(
                    modifier = Modifier
                        .width(20.dp)
                        .height(1.dp)
                        .background(palette.accent.copy(alpha = 0.45f))
                )
                Spacer(modifier = Modifier.width(10.dp))
                Box(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(palette.surface.copy(alpha = 0.85f))
                        .border(
                            width = 1.dp,
                            color = palette.accent.copy(alpha = 0.34f),
                            shape = CircleShape
                        )
                        .padding(horizontal = 14.dp, vertical = 4.dp)
                ) {
                    Text(
                        text = versionLabel,
                        color = palette.accent,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = 0.9.sp
                    )
                }
                Spacer(modifier = Modifier.width(10.dp))
                Box(
                    modifier = Modifier
                        .width(20.dp)
                        .height(1.dp)
                        .background(palette.accent.copy(alpha = 0.45f))
                )
            }
        }

        // Sleek bottom progress capsule
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(bottom = 36.dp)
                .width(96.dp)
                .height(3.5.dp)
                .clip(CircleShape)
                .background(palette.divider.copy(alpha = 0.65f))
                .alpha(titleAlpha.value)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .graphicsLayer {
                        scaleX = barProgress.value.coerceIn(0f, 1f)
                        transformOrigin = androidx.compose.ui.graphics.TransformOrigin(0f, 0.5f)
                    }
                    .clip(CircleShape)
                    .background(
                        Brush.horizontalGradient(
                            colors = listOf(palette.accent, palette.accentSoft)
                        )
                    )
            )
        }
    }
}
