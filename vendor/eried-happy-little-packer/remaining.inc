  byte left = 0;
  for (int i = 0; i < currentLevelTotalPieces; i++)
    if (!usedPieces[i])
      left++;
