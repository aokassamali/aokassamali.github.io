---
title: "A Two-Dimensional Analogue of the Poincaré Conjecture"
date: 2026-12-19
topics: []
project: "poincare-2d-analogue"
figures: {"torus.svg":"<svg class=\"gi\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 212\" width=\"480\" height=\"212\" role=\"img\">\n<title>A square polygonal model for the torus</title>\n<path class=\"gi-s1l\" stroke-width=\"1.7\" d=\"M162 28H318 M162 184H318\"/>\n<path class=\"gi-s2l\" stroke-width=\"1.7\" d=\"M162 184V28 M318 184V28\"/>\n<path class=\"gi-s1\" d=\"M290 28l-12 -5 3 5 -3 5z M290 184l-12 -5 3 5 -3 5z\"/>\n<path class=\"gi-s2\" d=\"M162 56l-5 12 5 -3 5 3z M318 56l-5 12 5 -3 5 3z\"/>\n<g class=\"gi-s2\"><circle cx=\"162\" cy=\"28\" r=\"2.7\"/><circle cx=\"318\" cy=\"28\" r=\"2.7\"/><circle cx=\"162\" cy=\"184\" r=\"2.7\"/><circle cx=\"318\" cy=\"184\" r=\"2.7\"/></g>\n<g text-anchor=\"middle\" class=\"gi-l\"><text class=\"gi-s1\" x=\"240\" y=\"18\">a</text><text class=\"gi-s1\" x=\"240\" y=\"201\">a</text><text x=\"147\" y=\"111\">b</text><text x=\"333\" y=\"111\">b</text></g>\n</svg>\n","projective-plane.svg":"<svg class=\"gi\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 212\" width=\"480\" height=\"212\" role=\"img\">\n<title>A disk model for ℝP²</title>\n<circle class=\"gi-s1l\" cx=\"240\" cy=\"106\" r=\"78\" stroke-width=\"1.7\"/>\n<path class=\"gi-s1\" d=\"M241 28l12 -4 -3 5 2 5z M239 184l-12 4 3 -5 -2 -5z\"/>\n<circle cx=\"240\" cy=\"28\" r=\"2.7\"/><circle cx=\"240\" cy=\"184\" r=\"2.7\"/>\n<g text-anchor=\"middle\" class=\"gi-l\"><text x=\"240\" y=\"18\">A</text><text x=\"240\" y=\"202\">B</text><text class=\"gi-s1\" x=\"147\" y=\"111\">c</text><text class=\"gi-s1\" x=\"333\" y=\"111\">c</text>\n<text x=\"240\" y=\"102\">x ∼ −x</text><text class=\"gi-sec\" x=\"240\" y=\"123\">on ∂D²</text></g>\n</svg>\n","two-cell.svg":"<svg class=\"gi\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 164\" width=\"480\" height=\"164\" role=\"img\">\n<title>Attaching a two-cell fills the loop f with a disk</title>\n<circle class=\"gi-g1\" cx=\"99\" cy=\"86\" r=\"54\"/>\n<circle class=\"gi-s1l\" cx=\"99\" cy=\"86\" r=\"54\" stroke-width=\"1.7\"/>\n<path class=\"gi-s1\" d=\"M147 61l-11 -8 6 0 3 -5z\"/>\n<path class=\"gi-s2l\" d=\"M170 86H251\" stroke-width=\"1.4\"/>\n<path class=\"gi-s2\" d=\"M254 86l-12 -5 3 5 -3 5z\"/>\n<path class=\"gi-box\" stroke-width=\"1.5\" d=\"M284 56Q286 26 315 27L410 33Q440 35 438 66L435 108Q433 137 404 138L303 144Q275 144 279 116Z\"/>\n<path class=\"gi-s1l\" stroke-width=\"1.8\" d=\"M309 86 C335 41 386 38 394 86 C387 130 337 134 309 86Z\"/>\n<circle cx=\"309\" cy=\"86\" r=\"2.8\"/>\n<path class=\"gi-s1\" d=\"M311 89l11 7 -6 1 -2 5z\"/>\n<g text-anchor=\"middle\" class=\"gi-l\"><text class=\"gi-s1\" x=\"99\" y=\"23\">S¹</text><text x=\"99\" y=\"91\">D²</text><text x=\"212\" y=\"75\">attach via f</text><text x=\"410\" y=\"56\">X</text><text class=\"gi-s1\" x=\"352\" y=\"134\">f</text></g>\n</svg>\n"}
---

**Abstract.** This paper studies the two-dimensional analogue of the Poincaré conjecture: that every closed, connected, and simply connected surface is homeomorphic to $S^2$. We assume the classification theorem for closed surfaces as well as the Seifert–van Kampen theorem. We use these results to derive presentations of the fundamental groups of orientable and nonorientable surfaces. Finally, we compute the abelianizations of these fundamental groups and show that all nonspherical closed surfaces have a nontrivial fundamental group.

## Introduction

I’ve always been interested in understanding the problems that mathematicians generally consider among the deepest and most difficult in the field. It provides me with a sense of grandeur when I think about how much there is left to learn and do within the field. That interest led me to read more about the Clay Millennium Prize Problems, where I learned that the Poincaré conjecture[^Poi04] is the only one that has been solved. I know it’s a matter of debate what exactly “the most difficult problem in math” means, but I do think there’s a general consensus that the Clay problems are among the most difficult.[^NG06]

So, I decided to learn more about it and later found an article called *Manifold Destiny* in *The New Yorker*. I learned a lot about Perelman and the story behind the proof, and I was just amazed and filled with this childlike curiosity. I know the actual proof is far beyond the scope of this seminar, but I wanted to use this project as a step toward understanding the Poincaré conjecture in a setting where I can work through the math myself while learning some of the basic ideas of algebraic topology.

**Theorem 1.1** (Two-dimensional Poincaré theorem). *Every closed, connected, simply connected surface is homeomorphic to $S^2$.*

Our goal is to see how theorem 1.1 arises from studying concrete polygonal models and calculations of the fundamental groups. The path we take is

> edge identifications → generators and relations → surface groups → abelianization → nontriviality.

There were a few things I found interesting while learning the material. For example, I never thought about how you could deform shapes into other shapes and how many polygonal models there are that can produce surfaces with particular fundamental groups. Even turning a square into a torus wasn’t something that was immediately apparent in my mind. It also took me some time to wrap my head around the fact that arcs in original polygons can only become loops after their endpoints are identified in quotient space. Overall, it was an enjoyable process learning a new subfield of mathematics.

We have organized the paper as follows. [Section 2](#background-and-assumed-results) showcases assumed results and goes over terminology. In [section 3](#polygonal-models-two-motivating-examples), we illustrate how polygonal identifications become group relations using the torus and the real projective plane. Within [Section 4](#wedges-of-circles-and-attaching-a-two-cell) we prove the wedge-of-circles result and the two-cell attachment lemma. [Section 5](#fundamental-groups-of-closed-surfaces) derives the general surface-group presentations, while [section 6](#abelianization-calculations) computes their abelianizations. Finally, [section 7](#proof-of-the-two-dimensional-theorem) proves theorem 1.1.

## Background and assumed results

**Surfaces and their classification**

A *surface* is a topological space where every point has a neighborhood homeomorphic to an open subset of $\mathbb{R}^2$. It is considered *closed* if it is compact and has no boundary. On an orientable surface, one can choose a local orientation globally so that it remains consistent. For a nonorientable surface, there exists a closed path along which orientation is reversed.

A *genus* is the number of handles on an orientable closed surface. $\Sigma_g$ is the orientable surface of genus $g$. For example, $\Sigma_0 = S^2$ and $\Sigma_1 = T^2$. We write $N_k$ for the nonorientable surface obtained as the connected sum of $k$ copies of the real projective plane $\mathbb{RP}^2$.

We assume the existence portion of the classification theorem for closed connected surfaces:[^Lee11]

**Theorem 2.1** (Classification of closed surfaces, assumed). *Every closed, connected surface is homeomorphic to one of*

$$
S^2,\;\Sigma_g\,(g\ge 1),\;N_k\,(k\ge 1).
$$

**Loops and fundamental groups**

Let $X$ be a topological space with basepoint $x_0$. A loop based at $x_0$ is a continuous map $\gamma:[0,1]\to X$ satisfying $\gamma(0)=\gamma(1)=x_0$. If a loop can be continuously deformed into another loop while keeping $x_0$ fixed, we say they represent the same element of the fundamental group. The homotopy class of a loop $\gamma$ is denoted by $[\gamma]$. The fundamental group $\pi_1(X,x_0)$ is the set of all such classes.

The group operation is to first traverse one loop and then the other. This is also called concatenation. The constant loop is the identity. The inverse of a loop is the same path traversed backward. A space is *simply connected* if it is path-connected and its fundamental group is trivial.

We assume the Seifert–van Kampen theorem and the standard computation

$$
\pi_1(S^1)\cong\mathbb{Z}.
$$

For the version of Seifert–van Kampen used below, see, for example, Hatcher, Section 1.2.[^Hat02]

**Generators, relations, and abelianization**

A presentation

$$
\small\langle x_1,\ldots,x_n\mid r_1{=}1,\ldots,r_m{=}1\rangle
$$

is defined as beginning with the free group on the generators $x_1,\ldots,x_n$ and imposing the listed relations. The normal closure is the smallest normal subgroup containing the relators.

For group elements $g$ and $h$, their commutator is

$$
[g,h]=ghg^{-1}h^{-1}.
$$

The abelianization of a group $G$ is

$$
G^{\mathrm{ab}}=G/[G,G],
$$

where $[G,G]$ is the subgroup generated by all commutators. Thus abelianization forces all elements to commute. We will consistently use the following implication going forward:

$$
G^{\mathrm{ab}}\ne\{0\}\quad\Longrightarrow\quad G\ne\{1\}.
$$

Meaning that a trivial group cannot have a nontrivial quotient.

This is the contrapositive to the logical statement that: if a group is trivial then every quotient of the group is trivial. Thus, we do not need to solve every group, just find a nontrivial quotient.

## Polygonal models: two motivating examples

We call a polygon together with instructions for pairing its boundary edges a polygonal model. The final surface is the quotient we obtain after using the prescribed pairings.

**The torus**

We use a square and identify the opposite sides going in the same direction to make a torus. If we read the boundary counterclockwise we get the word

$$
aba^{-1}b^{-1}.
$$

![A square polygonal model for the torus](figures/site/torus.svg)

*Figure 1: A square polygonal model for the torus. Opposite edges carrying the same label and arrow direction are identified.*

After edge identifications, the four vertices become one point. Paired horizontal edges become one loop $a$, and paired vertical edges become one loop $b$. The result is a wedge of two circles if we don’t include the interior of the square. Its fundamental group is the free group $F(a,b)$. If we attach the interior we can make the boundary path contractible which gives us the relation

$$
aba^{-1}b^{-1}=1.
$$

This relation is equivalent to $ab=ba$, so every element can be written in the form $a^m b^n$.

Consequently,

$$
\footnotesize \begin{aligned}
\pi_1(T^2)&\cong\langle a,b\mid aba^{-1}b^{-1}{=}1\rangle \\
&\cong\mathbb{Z}\oplus\mathbb{Z}.
\end{aligned}
$$

**The real projective plane**

We can use a disk where every boundary point is identified with its antipodal point to model the real projective plane

$$
x\sim -x\qquad (x\in\partial D^2).
$$

Choose antipodal points $A$ and $B$. This divides the circumference into two semicircle pieces. Going from one endpoint to the other on a piece gives us an arc. Once we identify $A$ and $B$, the image of each arc is a loop. The two arcs are themselves identified and become the same loop, denoted $c$.

![A disk model for ℝP²](figures/site/projective-plane.svg)

*Figure 2: A disk model for $\mathbb{RP}^2$. The arrows show that a trip around the entire boundary traverses the same quotient loop $c$ twice.*

One traversal of the circumference, or boundary, of the disk becomes $c^2$ in the quotient. Since the boundary bounds the filled disk, this loop is contractible, so

$$
\begin{aligned}
\pi_1(\mathbb{RP}^2)&\cong\langle c\mid c^2=1\rangle \\
&\cong\mathbb{Z}/2\mathbb{Z}.
\end{aligned}
$$

To provide some intuition for this, imagine you draw a perfect circle on a piece of paper. Cut off everything outside of the circle and everything inside the circle, leaving the marks you used to denote the circle alone. Take a ruler and define two points, $A$ and $B$, directly across each other. Then cut the circle along those points. If you put those two arcs you just made on top of each other, they should look indistinguishable from each other. You can even tape the arcs to make two mini circles, and put them on top of each other. This gives a mental picture of what we mean when we say that going around one circle is the same as saying we went around the other. The actual interior of the disk is not folded or identified point-for-point.

## Wedges of circles and attaching a two-cell

**The fundamental group of a wedge of circles**

Let

$$
W_n=\bigvee_{i=1}^n S^1
$$

be a wedge of $n$ circles, meaning that all circles share one common basepoint.

**Proposition 4.1.** *For $n\ge 1$,*

$$
\pi_1(W_n)\cong F_n,
$$

*the free group on $n$ generators.*

*Proof.* For $n=1$, we assume that $\pi_1(S^1)\cong\mathbb{Z}$, which is the free group on one generator. Using induction, we write $W_n=W_{n-1}\vee S^1$. Choose open neighborhoods that deformation retract onto the two corresponding wedge summands and whose intersection is contractible. By the Seifert–van Kampen theorem,

$$
\footnotesize \begin{aligned}
\pi_1(W_n)&\cong\pi_1(W_{n-1})*\pi_1(S^1) \\
&\cong F_{n-1}*\mathbb{Z} \\
&\cong F_n.\quad\square
\end{aligned}
$$

Here $\ast$ denotes the free product of groups.

A geometric representation is that a loop in $W_n$ is a word recording the particular circle traversed, the direction of its traversal, and the order of its traversal. The only automatic reductions are adjacent inverse cancellations because we have no two-dimensional region filling any of the loops.

**The two-cell attachment lemma**

Let $f:S^1\to X$ be a loop in a path-connected space $X$. The notation

$$
X\cup_f D^2
$$

means that the boundary of a disk is glued to $X$ according to $f$.

![Attaching a two-cell fills the loop f with a disk](figures/site/two-cell.svg)

*Figure 3: Attaching a two-cell fills the loop $f$ with a disk.*

**Lemma 4.2** (Two-cell attachment lemma). *If $X$ is path-connected and $f:S^1\to X$ is a based loop, then*

$$
\small \pi_1(X\cup_f D^2)\cong\pi_1(X)/\langle\!\langle [f]\rangle\!\rangle.
$$

*Proof.* Let $Y=X\cup_f D^2$. Choose an open set $U\subseteq Y$ containing $X$ and an annular collar of the attached disk. This set deformation retracts onto $X$, so $\pi_1(U)\cong\pi_1(X)$. Then, choose a second open set $V$ around the center of the disk and enlarge it slightly into the collar. The set $V$ is contractible. The intersection $U\cap V$ deformation retracts onto a circle.

A generator of $\pi_1(U\cap V)\cong\mathbb{Z}$ maps to $[f]$ in $\pi_1(U)$, because the annular loop can be pushed outward to the attaching boundary. The same generator maps to the identity in $\pi_1(V)$, because it bounds a disk there. Thus, Seifert–van Kampen identifies $[f]$ with the identity in $\pi_1(Y)$. Algebraically, the resulting group is the quotient of $\pi_1(X)$ by the normal closure of $[f]$. $\square$

In summary we can notice the connection between transitioning from geometry to algebra. Geometrically the disk is filling the loop and algebraically the quotient is adding the relation $[f]=1$.

## Fundamental groups of closed surfaces

**Orientable surfaces**

A genus-$g$ orientable surface has a $4g$-gon model with boundary word

$$
a_1 b_1 a_1^{-1} b_1^{-1}\cdots a_g b_g a_g^{-1} b_g^{-1}.
$$

Pairing all the edges allows the vertices to become one point and the glued boundary becomes a wedge of $2g$ circles. By Proposition 4.1, its fundamental group is free on

$$
a_1,b_1,\ldots,a_g,b_g.
$$

The polygon interior is a two-cell attached along the product of commutators

$$
[a_1,b_1]\cdots[a_g,b_g].
$$

Applying Lemma 4.2 gives the following presentation.

**Proposition 5.1.** *For $g\ge 1$,*

$$
\small \begin{gathered}
\pi_1(\Sigma_g)\cong \\
\langle a_1,b_1,\ldots,a_g,b_g\mid \\
{[a_1,b_1]}\cdots[a_g,b_g]=1\rangle.
\end{gathered}
$$

Per handle, we notice there are two basic loop directions. The full boundary route around all the handles becomes contractible because it bounds the polygon’s interior.

**Nonorientable surfaces**

A nonorientable surface $N_k$ has a $2k$-gon model with boundary word

$$
\begin{gathered}
c_1c_1c_2c_2\cdots c_kc_k \\
{}=c_1^2c_2^2\cdots c_k^2.
\end{gathered}
$$

The glued boundary is a wedge of $k$ circles, and the polygon interior is a two-cell attached along the displayed word. Thus:

**Proposition 5.2.** *For $k\ge 1$,*

$$
\small \begin{gathered}
\pi_1(N_k)\cong \\
\langle c_1,\ldots,c_k\mid c_1^2\cdots c_k^2{=}1\rangle.
\end{gathered}
$$

For $k=1$, this recovers the projective plane $\mathbb{RP}^2$. For $k=2$, it gives one standard presentation of the Klein bottle group.

## Abelianization calculations

**The orientable case**

Commutators become the identity within the abelianization. Thus, the defining relation in theorem 5.1 imposes no remaining condition. The $2g$ generators are unrestricted, giving

$$
\boxed{\pi_1(\Sigma_g)^{\mathrm{ab}}\cong\mathbb{Z}^{2g}.}
$$

For every $g\ge 1$, this group is nontrivial, so $\pi_1(\Sigma_g)$ is nontrivial.

**The nonorientable case**

After abelianization we switch to additive notation. The relation

$$
c_1^2\cdots c_k^2=1
$$

becomes

$$
\begin{gathered}
2c_1+\cdots+2c_k=0, \\
\text{or equivalently} \\
2(c_1+\cdots+c_k)=0.
\end{gathered}
$$

Set

$$
\begin{aligned}
d_1&=c_1+\cdots+c_k, \\
d_i&=c_i\quad (2\le i\le k).
\end{aligned}
$$

This is a valid change of generators because

$$
c_1=d_1-d_2-\cdots-d_k.
$$

In the new coordinates, the only relation is $2d_1=0$. Hence, $d_1$ generates a copy of $\mathbb{Z}/2\mathbb{Z}$, while $d_2,\ldots,d_k$ generate $k-1$ free integer directions. Therefore

$$
\boxed{\pi_1(N_k)^{\mathrm{ab}}\cong\mathbb{Z}^{k-1}\oplus\mathbb{Z}/2\mathbb{Z}.}
$$

This is nontrivial for every $k\ge 1$, so $\pi_1(N_k)$ is nontrivial.

We can witness that after simplification in each case we have a nontrivial result. Regarding abelianization in the orientable case we see that two integer directions survive for each handle. In the nonorientable case there is a parity obstruction, the $\mathbb{Z}/2\mathbb{Z}$ term, that always survives.

## Proof of the two-dimensional theorem

Note that $S^2$ is simply connected. First, cover it by two slightly enlarged hemispheres. Each is contractible and the intersection between them is an annular neighborhood of the equator. Seifert–van Kampen implies that the fundamental group of the union is trivial.

*Proof of theorem 1.1.* Let $M$ be a closed, connected, simply connected surface. By theorem 2.1, $M$ is homeomorphic to one of

$$
S^2,\;\Sigma_g\,(g\ge 1),\;N_k\,(k\ge 1).
$$

For $g\ge 1$,

$$
\pi_1(\Sigma_g)^{\mathrm{ab}}\cong\mathbb{Z}^{2g}\ne\{0\},
$$

so $\pi_1(\Sigma_g)$ is nontrivial. For $k\ge 1$,

$$
\small \begin{aligned}
\pi_1(N_k)^{\mathrm{ab}}&\cong\mathbb{Z}^{k-1}\oplus\mathbb{Z}/2\mathbb{Z} \\
&\ne\{0\},
\end{aligned}
$$

so $\pi_1(N_k)$ is also nontrivial. Since $M$ is simply connected, neither case is possible. The only remaining possibility is

$$
M\cong S^2.\quad\square
$$

## Conclusion

We use the classification theorem to reduce the problem to a list of possible surfaces, but the fundamental-group calculations explain why all non-spherical surfaces must be eliminated. First, we use polygonal models to turn the geometry of edge identifications into generators and relations. Then we observe that attaching the polygon interior creates one relation, and finally abelianization retains the information we need to prove nontriviality.

Conceptually throughout this process, attaching the topological ideas to themes we are learning in our real analysis seminar made this project most approachable. For example, thinking about how $\mathbb{Z}/5\mathbb{Z}$ groups integers into equivalence classes using their remainders after division by 5 helped me understand how a similar structure works when using a quotient on a topological space. Remaining in the 2D space also helped me visualize much of the topological machinery that was going on as we deformed objects. Overall, I think this was an interesting introduction to Topology and I’m looking forward to exploring the subfield more.

[^Poi04]: Henri Poincaré. “Cinquième complément à l’Analysis situs”. In: *Rendiconti del Circolo Matematico di Palermo* 18 (1904), pp. 45–110. doi: [10.1007/BF03014091](https://doi.org/10.1007/BF03014091).

[^NG06]: Sylvia Nasar and David Gruber. “Manifold Destiny”. In: *The New Yorker* (Aug. 2006).

[^Lee11]: John M. Lee. *Introduction to Topological Manifolds*. 2nd ed. Vol. 202. Graduate Texts in Mathematics. New York: Springer, 2011, Chapter 6. doi: [10.1007/978-1-4419-7940-7](https://doi.org/10.1007/978-1-4419-7940-7).

[^Hat02]: Allen Hatcher. *Algebraic Topology*. Cambridge University Press, 2002.
