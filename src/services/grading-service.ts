export function validateScore(score:number,maxScore:number){if(!Number.isInteger(score))return"SCORE_MUST_BE_INTEGER";if(score<0||score>maxScore)return"SCORE_OUT_OF_RANGE";return null;}
