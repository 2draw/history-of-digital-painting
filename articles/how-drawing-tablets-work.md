---
title: "How drawing tablets work"
description: "How a tablet or a screen knows where the pen is, how hard it presses, and how far it leans, from the light pen to the Apple Pencil."
order: 5
---

**A drawing tablet** tells the computer where the pen is, over and over, while the hand moves. Better ones also sense pressure and tilt.
## Light pens, 1950s
@photo lightpen
A **light pen**, first made at MIT in the 1950s, has a light sensor in its tip and is held against a picture tube. A beam sweeps across the glass to draw the picture. When it passes under the pen, the sensor sees the glow, and the computer works out the place from where the beam was at that moment.[^wplight] At MIT in 1963, people drew with one in Ivan Sutherland’s program Sketchpad.[^wpsketch]
@draw beam | The beam draws the screen row by row until it passes the pen.
## A grid of wires, 1963
The RAND Corporation’s **RAND Tablet**, in use from 1963, moved the pen from the screen to the desk.[^randmemo] Under its 10-inch square surface lay a grid of wires, each with a signal of its own, and the pen picked up the ones beneath it.[^wprand,chmrand] Its makers called the line it drew “ink.”[^randmemo]

Ten years later, people painted in [[superpaint]] with a pen and tablet.[^e0:1]
## Sheets that touch, 1983
@photo koalapad
The KoalaPad of 1983 brought a tablet to home computers, along with a paint program, [[koalapainter]].[^koalapainter:3] It was a **resistive** pad:[^koalapainter:4] two thin sheets that carry electricity, with a gap between them. Pressing makes them meet, and the voltage at that spot gives the place.[^wpresist] A finger works as well as a stylus.[^koalapainter:3]
@draw sheets | A push closes the gap at one point.
## Magnetic pens, 1984
@photo intuos
Wacom’s first tablet, in 1984, already had a pen without a cord. Its SD Series of 1987 used **electromagnetic resonance**, or EMR, which its pens are still built on.[^e4:1]

Rows of coils under the surface send out a magnetic field. A small coil in the pen rings in answer, at a pitch of its own, and the tablet listens for it.[^wptablet,patchouli] The same field powers the pen, so it needs no battery.[^emr]
- **Position** comes from comparing the coil that hears the pen best with the ones beside it.[^tilt]
- **Pressure** moves a small part behind the tip.[^tippat] In a simple pen, that changes the pitch.[^patchouli]
- **Tilt** shows in the coils farther out, which hear a leaning pen more strongly on one side.[^tilt]
- **Hovering** works because the pen answers before it touches.[^wptablet]
@draw coils | How strongly each coil hears an upright pen and a leaning one.
Other makers, such as XPPen, now sell pens of this kind.[^xppen]
## Pen computers, 1989
@photo pencomputer
A **pen computer** was a portable computer you wrote on with a pen instead of typing, an early tablet. The GRiDPad came out in September 1989. Wikipedia calls it the first commercially successful tablet computer.[^wpgrid] PenPoint, an operating system for them from GO Corporation, came out in 1991.[^wppen]

SmartSketch, a drawing program for pen computers, was about to ship when GO failed in January 1994. Its makers moved it to Windows and the Mac, and it grew into [[flash]].[^flash:2]
## Drawing on the screen, 2001
@photo cintiq
The same sensor can go behind a display.[^emr] In September 2001 Wacom announced the Cintiq, a 15-inch screen drawn on directly with a pen.[^e13:1]
@photo tabletpc
Microsoft and its partners launched the **Tablet PC** on November 7, 2002: a Windows XP computer with a pen.[^sketchbook:2] Most of the first ones used Wacom’s system. Compaq’s TC1000 used one from FinePoint, whose pen took an AAAA battery.[^tc1000]
!sketchbook 2.0
Alias announced [[sketchbook|SketchBook Pro]] on the day of the launch.[^sketchbook:1,sketchbook:2] [[artrage]] won Microsoft’s contest for Tablet PC programs in December 2004.[^artrage:4]
## JTablet, 2002
@photo jtablet
Many drawing programs on the web were Java applets. **JTablet**, a plug-in for Java, let them read how hard a pen pressed.[^jttut] Marcello Bastéa-Forte, who runs [[2draw]], built it, and its first beta came out on September 6, 2002.[^e45:1] A rewrite a year later added tilt.[^jt2003]

These programs used it:
- [[lascaux-sketch]], for size and opacity.[^lascaux-sketch:2]
- [[shipainter]], also for size and opacity, turned on with its **P** button.[^jt2003,jtjp,jttut]
- [[artgrounds|Sketcher]], the shared canvas of ArtGrounds.[^artgrounds:2]
- [[chibipaint]].[^chibipaint:10]
- [[ratemydrawings]], in its JavaDraw app.[^ratemydrawings:12]
- [[paintchat]], in version 3.66.[^paintchat:8]
- [[fatpaint]], a Flash app, from November 2010.[^fatpaint:3,fatpaint:4]

JTablet was made for Windows. JTablet 2, an alpha tested in 2010, added the Mac.[^artgrounds:20,jtsite]
## The Galaxy Note, 2011
@photo galaxynote
Samsung’s Galaxy Note of 2011 was the first smartphone with Wacom’s pen system.[^feel] Its **S Pen** senses pressure and slides into the bottom of the phone.[^note] Samsung opened [[penup]] in 2013 for people to share what they drew with it.[^penup:2]
## Pens the touch screen can hear, 2014
An **active electrostatic** pen needs no coils. It sends out a small electric signal, and the touch screen picks it up with the sensor it already has for fingers.[^emr,tippat] In 2014 Microsoft’s Surface Pro 3 changed from Wacom’s pens to one of these, from N-trig.[^sp3,ntrig,duosense]
## The Apple Pencil, 2015
@photo applepencil
The Apple Pencil was introduced with the iPad Pro in September 2015, and senses pressure and tilt. Apple redesigned the iPad’s touch layer to work with it.[^e19:1] In an Apple patent, the pen’s signal can also carry how hard it is pressed.[^applepat]

iFixit took one apart and found two senders in the tip. By comparing them, the iPad can tell which way the pen leans.[^ifixit]
@draw emit | The two senders line up when the pen is upright and move apart when it leans.
The Apple Pencil Pro of 2024 added a gyroscope, so turning the pen turns a flat or shaped brush.[^pencilpro]
## From the pen to the program, 2015 to today
!procreate 3
All of this reaches a paint program as numbers. On Windows, a program can ask the tablet’s driver for them through Wintab.[^wintab] The web’s standard for pens, Pointer Events, dates from 2015 and gives pressure as a number from 0 to 1.[^e38:1] [[procreate]] added the Apple Pencil in version 3.[^e19:2]

Pressure might set the width of a line or how dark it is. [[how-brushes-work]] explains more, and [[f:pressure]] lists the programs that use it.
@table pens
