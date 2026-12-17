package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val SketchWebDarkColorScheme = darkColorScheme(
    primary = SkyAccent,
    onPrimary = SkyOnPrimary,
    primaryContainer = SkyContainer,
    onPrimaryContainer = SkyOnContainer,
    secondary = PeachAccent,
    onSecondary = PeachOnSecondary,
    secondaryContainer = PeachContainer,
    onSecondaryContainer = PeachOnContainer,
    tertiary = EmeraldAccent,
    onTertiary = EmeraldOnTertiary,
    tertiaryContainer = EmeraldContainer,
    onTertiaryContainer = EmeraldOnContainer,
    background = ObsidianBg,
    onBackground = TextPrimaryDark,
    surface = SurfaceDark,
    onSurface = TextPrimaryDark,
    surfaceVariant = SurfaceContainerDark,
    onSurfaceVariant = TextMutedDark,
    surfaceContainerLowest = ObsidianBg,
    surfaceContainerLow = SurfaceDark,
    surfaceContainer = SurfaceContainerDark,
    surfaceContainerHigh = SurfaceElevatedDark,
    outline = OutlineDark,
    outlineVariant = OutlineDark,
    error = DangerRed,
    errorContainer = DangerContainer,
    onErrorContainer = OnDangerContainer
)

private val SketchWebLightColorScheme = lightColorScheme(
    primary = PrimaryLight,
    onPrimary = SurfaceLight,
    secondary = SecondaryLight,
    onSecondary = SurfaceLight,
    tertiary = TertiaryLight,
    onTertiary = SurfaceLight,
    background = LightBg,
    onBackground = TextPrimaryLight,
    surface = SurfaceLight,
    onSurface = TextPrimaryLight,
    surfaceVariant = SurfaceContainerLight,
    onSurfaceVariant = TextMutedLight,
    outline = OutlineLight
)

@Composable
fun SketchWebTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) SketchWebDarkColorScheme else SketchWebLightColorScheme
    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}
