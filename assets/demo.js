// Original illustrative practice questions, not official CISIA items.
export const DEMO = {
  id: "studio-demo",
  title: "Interface demonstration",
  description: "A short, original set for testing the experience. It is not a full-length mock exam.",
  sections: [
    {id:"reading",title:"Reading comprehension",minutes:30,questions:[
      {id:"r1",category:"Main idea and global comprehension",topic:"Main idea",passage:"Many coastal towns have restored wetlands instead of constructing additional seawalls. Wetlands absorb water during storms, provide habitats for birds, and filter pollutants from runoff. However, the restoration process requires available land and several years of maintenance before the benefits become apparent. As a result, planners increasingly combine restored wetlands with existing flood barriers rather than relying exclusively on either approach.",prompt:"Which statement best captures the main point of the passage?",options:["Wetlands eliminate the need for all flood barriers.","Wetland restoration works best as part of a broader flood-protection strategy.","Seawalls are always less expensive than wetlands.","Restored wetlands provide immediate benefits.","Coastal towns should stop maintaining flood barriers."],correct:1},
      {id:"r2",category:"Figurative language and inference",topic:"Inference",passage:"An urban library introduced evening opening hours on two weekdays. Although total weekly attendance rose only slightly, visits by people who worked full-time increased substantially. The library then retained the extended hours despite the small change in overall attendance.",prompt:"What can reasonably be inferred from the passage?",options:["The library prioritised serving a group that previously had limited access.","Most visitors stopped coming during the day.","The library added evening hours every day.","Full-time workers were the only people using the library.","All attendance growth occurred on weekends."],correct:0},
      {id:"r3",category:"Explicit information and detail",topic:"Evidence",passage:"Researchers placed identical seedlings in three rooms that differed only in light intensity. After six weeks, seedlings in moderate light had grown the most. Seedlings in low light grew slowly, while several in the highest light treatment developed damaged leaves.",prompt:"Which conclusion is best supported by these observations?",options:["Light intensity has no effect on plant growth.","Plants require the maximum possible light intensity.","Moderate light was associated with the greatest growth under these conditions.","All plants experienced identical growth.","Low light caused the observed leaf damage."],correct:2}
    ]},
    {id:"math",title:"Mathematics",minutes:30,questions:[
      {id:"m1",category:"Algebra",topic:"Linear equations",prompt:"If \\(3x-7=2x+5\\), what is the value of \\(x\\)?",options:["2","5","−12","12","−2"],correct:3},
      {id:"m2",category:"Functions",topic:"Quadratics",prompt:"The function \\(f(x)=x^2-6x+10\\) has a minimum value equal to:",options:["−1","0","1","3","10"],correct:2},
      {id:"m3",category:"Combinatorics and probability",topic:"Probability",prompt:"A box contains 3 green and 5 blue counters. Two counters are selected at random without replacement. What is the probability that both are green?",options:["3/28","1/8","3/8","9/64","1/4"],correct:0}
    ]},
    {id:"reasoning",title:"Reasoning on text and data",minutes:30,questions:[
      {id:"d1",category:"Interpretation and manipulation of data",topic:"Tables and percentages",table:{caption:"Tickets sold at a museum",headers:["Day","Adults","Students"],rows:[["Monday","80","40"],["Tuesday","60","50"],["Wednesday","90","30"]]},prompt:"On which day did student tickets constitute the greatest percentage of all tickets sold?",options:["Monday","Tuesday","Wednesday","Monday and Wednesday equally","The information is insufficient."],correct:1},
      {id:"d2",category:"Logic and deductive reasoning",topic:"Logical deduction",prompt:"Every member of the robotics club attends the science fair. No student who attends the science fair is absent on Friday. Which statement must be true?",options:["All students attend the science fair.","Anyone absent on Friday is a member of the robotics club.","Every robotics club member is present on Friday.","Every student present on Friday is a robotics club member.","No science fair attendee belongs to any club."],correct:2},
      {id:"d3",category:"Problem solving and basic mathematical language",topic:"Sets",prompt:"Of 120 students, 72 study French, 54 study German and 18 study both. How many study neither language?",options:["6","12","18","24","30"],correct:1}
    ]},
    {id:"chemistry",title:"Chemistry",minutes:20,questions:[
      {id:"c1",category:"Chemical Reactions and Stoichiometry",topic:"Reaction ratios",prompt:"For the reaction N₂ + 3H₂ → 2NH₃, how many moles of hydrogen react completely with 2 moles of nitrogen?",options:["1 mol","2 mol","3 mol","4 mol","6 mol"],correct:4}
    ]},
    {id:"physics",title:"Physics",minutes:10,questions:[
      {id:"p1",category:"Point particle dynamics, energy and work",topic:"Mechanics",prompt:"A body of mass 4 kg accelerates at 3 m/s² along a straight line. What is the magnitude of the net force?",options:["1 N","7 N","12 N","16 N","24 N"],correct:2},
      {id:"p2",category:"Electromagnetism principles",topic:"Electric circuits",prompt:"A 6 Ω resistor is connected to an ideal 12 V battery. What is the current through the resistor?",options:["0.5 A","2 A","6 A","18 A","72 A"],correct:1},
      {id:"p3",category:"Point particle dynamics, energy and work",topic:"Energy",prompt:"A ball is dropped from rest, with negligible air resistance. As it falls, which quantity remains constant?",options:["Velocity","Kinetic energy","Gravitational potential energy","Total mechanical energy","Momentum"],correct:3}
    ]}
  ]
};
