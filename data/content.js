/* Built by scripts/build_app.py. Edit content/, not this file. */
window.BP_CONTENT = {
 "version": "27c9bbf3",
 "edition": "preview",
 "pathways": [
  {
   "id": "krebs",
   "name": "Krebs cycle",
   "aka": [
    "Citric acid cycle",
    "TCA cycle"
   ],
   "layout": "ring",
   "location": "Mitochondrial matrix",
   "entry": {
    "compound": "acetyl_coa",
    "joins": "oxaloacetate",
    "note": "Acetyl-CoA (2C) joins oxaloacetate (4C) to make citrate (6C)."
   },
   "review": "Drafted from the standard pathway. Each fact still needs a page reference in Campbell 10e, Alberts MBoC 6e and Lehninger 6e before expert review.",
   "compounds": [
    {
     "id": "oxaloacetate",
     "name": "Oxaloacetate",
     "carbons": 4,
     "aliases": [
      "oaa"
     ]
    },
    {
     "id": "citrate",
     "name": "Citrate",
     "carbons": 6,
     "aliases": [
      "citric acid"
     ]
    },
    {
     "id": "isocitrate",
     "name": "Isocitrate",
     "carbons": 6,
     "aliases": []
    },
    {
     "id": "alpha_ketoglutarate",
     "name": "α-Ketoglutarate",
     "carbons": 5,
     "aliases": [
      "alpha-ketoglutarate",
      "a-ketoglutarate",
      "2-oxoglutarate"
     ]
    },
    {
     "id": "succinyl_coa",
     "name": "Succinyl-CoA",
     "carbons": 4,
     "aliases": [
      "succinyl coa"
     ]
    },
    {
     "id": "succinate",
     "name": "Succinate",
     "carbons": 4,
     "aliases": []
    },
    {
     "id": "fumarate",
     "name": "Fumarate",
     "carbons": 4,
     "aliases": []
    },
    {
     "id": "malate",
     "name": "Malate",
     "carbons": 4,
     "aliases": [
      "l-malate"
     ]
    }
   ],
   "steps": [
    {
     "n": 1,
     "from": "oxaloacetate",
     "to": "citrate",
     "adds": "Acetyl-CoA",
     "enzyme": {
      "id": "citrate_synthase",
      "name": "Citrate synthase",
      "short": "CS"
     },
     "released": [
      "CoA"
     ]
    },
    {
     "n": 2,
     "from": "citrate",
     "to": "isocitrate",
     "enzyme": {
      "id": "aconitase",
      "name": "Aconitase",
      "short": "ACO"
     },
     "released": []
    },
    {
     "n": 3,
     "from": "isocitrate",
     "to": "alpha_ketoglutarate",
     "enzyme": {
      "id": "isocitrate_dh",
      "name": "Isocitrate dehydrogenase",
      "short": "IDH"
     },
     "released": [
      "NADH",
      "CO2"
     ]
    },
    {
     "n": 4,
     "from": "alpha_ketoglutarate",
     "to": "succinyl_coa",
     "enzyme": {
      "id": "akg_dh",
      "name": "α-Ketoglutarate dehydrogenase",
      "short": "αKGDH"
     },
     "released": [
      "NADH",
      "CO2"
     ]
    },
    {
     "n": 5,
     "from": "succinyl_coa",
     "to": "succinate",
     "enzyme": {
      "id": "succinyl_coa_synthetase",
      "name": "Succinyl-CoA synthetase",
      "short": "SCS"
     },
     "released": [
      "GTP"
     ]
    },
    {
     "n": 6,
     "from": "succinate",
     "to": "fumarate",
     "enzyme": {
      "id": "succinate_dh",
      "name": "Succinate dehydrogenase",
      "short": "SDH"
     },
     "released": [
      "FADH2"
     ]
    },
    {
     "n": 7,
     "from": "fumarate",
     "to": "malate",
     "enzyme": {
      "id": "fumarase",
      "name": "Fumarase",
      "short": "FUM"
     },
     "released": []
    },
    {
     "n": 8,
     "from": "malate",
     "to": "oxaloacetate",
     "enzyme": {
      "id": "malate_dh",
      "name": "Malate dehydrogenase",
      "short": "MDH"
     },
     "released": [
      "NADH"
     ]
    }
   ],
   "decoys": {
    "compounds": [
     {
      "id": "pyruvate",
      "name": "Pyruvate",
      "carbons": 3,
      "why": "Pyruvate is the end of glycolysis. It enters the cycle only after it becomes acetyl-CoA."
     },
     {
      "id": "lactate",
      "name": "Lactate",
      "carbons": 3,
      "why": "Lactate comes from fermentation, when pyruvate is reduced without oxygen. It is not a cycle intermediate."
     },
     {
      "id": "glucose_6_phosphate",
      "name": "Glucose 6-phosphate",
      "carbons": 6,
      "why": "Glucose 6-phosphate is the first stop in glycolysis, in the cytoplasm, not the cycle."
     },
     {
      "id": "acetyl_coa",
      "name": "Acetyl-CoA",
      "carbons": 2,
      "why": "Acetyl-CoA feeds the cycle, but it is not one of the ring's 8 intermediates. It joins oxaloacetate to make citrate."
     }
    ],
    "enzymes": [
     {
      "id": "pyruvate_dh",
      "name": "Pyruvate dehydrogenase",
      "short": "PDH",
      "why": "Pyruvate dehydrogenase turns pyruvate into acetyl-CoA, the step just before the cycle."
     },
     {
      "id": "hexokinase",
      "name": "Hexokinase",
      "short": "HK",
      "why": "Hexokinase is the first enzyme of glycolysis."
     },
     {
      "id": "pyruvate_carboxylase",
      "name": "Pyruvate carboxylase",
      "short": "PC",
      "why": "Pyruvate carboxylase refills oxaloacetate from pyruvate. It feeds the cycle but is not one of its 8 steps."
     }
    ]
   },
   "totals": {
    "CO2": 2,
    "NADH": 3,
    "FADH2": 1,
    "GTP": 1
   },
   "totalsNote": "Per turn, per acetyl-CoA. One glucose makes two acetyl-CoA, so double these per glucose. Some books count ATP instead of GTP at step 5."
  }
 ]
};
