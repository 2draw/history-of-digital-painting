---
title: "How brushes work"
description: "The ways a program turns a moving pen into a mark: lines of pixels, dabs, outlines, triangles, and shaders."
order: 4
---

**A brush stroke** reaches the program as a row of points. As the pen moves, the program writes down where it was and how hard it pressed.[^problem] The mark between those points is up to the program, and there are only a few ways to make it. Many programs use more than one.
## Lines of pixels
@photo plotter
The oldest method here was made for a pen on paper. At IBM’s laboratory in San Jose, Jack Bresenham needed a computer to draw straight lines on a Calcomp plotter. **Bresenham’s algorithm** was in use there by the summer of 1962, by his own account, and IBM’s journal printed it in 1965.[^nist]

It takes one step at a time along the longer direction and keeps count of how far it has strayed from the true line. When the error grows too large, it steps sideways.[^nist] That takes only whole numbers, and only adding, subtracting, and doubling, which suited the machines of the time.[^wpline]
@draw line | The algorithm’s choice of squares for the line in color.
Paint programs that work in hard-edged pixels still use it. It is in the code of [[jspaint]],[^c-jspaint] [[paintbbs-neo]],[^c-neo] and [[aseprite]]. Aseprite’s lines, circles, and ellipses all come from Alois Zingl’s versions of it.[^c-aseprite]

Circles had a trick of their own. Bill Atkinson, who wrote [[macpaint]], drew them for the Lisa and the Macintosh with nothing but adding and subtracting. He used the fact that odd numbers add up to squares: 1 + 3 = 4, and 1 + 3 + 5 = 9.[^folk]
## Dabs
!krita
Most brushes are a small picture stamped again and again along the path. Each print is called a **dab** or a stamp. Close together, the prints look like one stroke. More than 90 percent of the brushes in popular paint programs work this way, according to Shen Ciao, who studies how strokes are drawn. That includes brushes in [[photoshop]] and [[krita]].[^problem,stamp]
@draw dabs | One stroke with its dabs far apart, closer, and close enough to merge. Pressure sets their size.
The idea goes back to the 1970s. In Alvy Ray Smith’s Paint, any picture could be the brush. Over the winter of 1976 to 1977 he wrote Paint3, in which each pixel of the brush could have its own opacity. That gave him an airbrush for free: a brush that is solid in the middle and fades toward its edge.[^smith]

Many brush settings are really about the dabs:
- **Spacing** is how far apart they fall. [[procreate]]’s handbook describes brush shapes that merge into “one single fluid stroke” when there is no space between them.[^procreate] Krita has the same setting.[^krita]
- **Jitter** moves each dab a little off the path, or varies the gaps.[^procreate]
- **Pressure** can change the size or opacity of each dab.[^c-klecks]
## Lines that join up
!harmony
[[harmony]] makes its marks from thin, faint lines. Its Sketchy brush remembers every point you have drawn. At each new one, it also draws lines toward some of the earlier points nearby, picked at random and more often when they are close.[^c-harmony] Shading builds up wherever the pen goes back and forth.
## Outlines and vectors
A stroke can also be kept as a shape. The program works out the two edges of the mark, joins them into one closed outline, and fills it. Because the shape is stored as points and curves, it stays sharp at any size and can be changed later.
@draw outline | The pen’s points run down the middle. The outline around them is what gets filled.
From the start, [[illustrator]] drew with the curves of PostScript, Adobe’s printing language.[^illustrator:3] Steve Ruiz’s perfect-freehand turns a moving pen into an outline, wider where the pen presses harder.[^c-freehand] [[excalidraw]] uses it for strokes that vary in width,[^c-excalidraw] and [[tldraw]] has a version of its own.[^c-tldraw]
!expression
An outline doesn’t have to be plain. In 1994 Siu Chi Hsu and Irene Lee showed **skeletal strokes**, which bend any drawing along a path.[^expression:3] [[expression]] was built on them.[^expression:3,expression:6] [[lascauxpro]] has layers of pixels and layers of vectors, and lays any of its brushes along a path that can still be edited.[^lascauxpro:7]
@draw bend | One drawing, straight and then bent along a curve.
## Triangles
Graphics cards draw triangles, so a stroke for one has to be cut into them. In a **triangle strip**, every new point makes a triangle with the two before it, and a long ribbon needs few points. Tilt Brush, Google’s painting program for virtual reality, builds some of its brushes as flat ribbons of joined rectangles, two triangles each.[^c-tilt]
@draw strip | A stroke as a strip of triangles. Each one shares an edge with the next.
Flat strokes often use a shorter recipe. The program lays a rectangle over each piece of the path, and the graphics card throws away the corners so that the ends come out round.[^vanilla] Dabs can be sent the same way: [[lascaux-pocket]] draws each of its dabs as a strip of two triangles.[^c-pocket]
## Shaders
A **shader** is a small program that the graphics card runs for every pixel at the same time.[^shaders] Each pixel is told where it is and answers with a color. For a stroke, it can measure how far it is from the pen’s path and shade itself to match.
@draw shade | Each square picks its own shade from its distance to the line.
In 2024 Ciao and colleagues published ways to draw plain, stamped, and airbrushed strokes in shaders while the strokes stay editable as vectors.[^ciallo]

Shaders also do work that is hard to do one dab at a time, such as moving wet paint. [[inkwash]], [[paintwheel]], and [[pigmentlab]] simulate water and pigment on the graphics card.[^inkwash:2,paintwheel:1,pigmentlab:1] [[sara]] uses the card to stamp dabs and to light the thickness of the paint.[^sara:1] More on those is in [[natural-media]].
## Bristles
In 1986 Steve Strassmann modeled a brush as a set of bristles that change as the stroke goes on. He was after the look of sumi, Japanese ink painting.[^hairy] [[lascauxpro]] has a bristle brush too, next to stamps, ribbons, and scattered particles.[^c-pro]
## Filling an area
The paint bucket starts at one pixel and spreads to every neighbor of the same color. That works when the edges are hard. Around a soft edge, it leaves a pale fringe, because the edge pixels are neither one color nor the other. Alvy Ray Smith’s “Tint Fill” of 1979 changed the tint of those pixels and kept their shading.[^tint]
@table brushes
