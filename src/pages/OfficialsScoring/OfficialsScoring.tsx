// ============================================================================
// SPORTXTREME EVENTS — Compatibility Scoring Route (/officials/scoring)
// Enforces Authentication & Strict Sport+Match RBAC via UmpireMatchScoring
// ============================================================================

import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AuthService } from '../../services/auth.service';
import { UmpireMatchScoring } from '../Officials/UmpireMatchScoring';

export const OfficialsScoring: React.FC = () => {
  const [searchParams] = useSearchParams();
  const requestedMatchId = searchParams.get('matchId');
  const currentOfficial = AuthService.getCurrentOfficial();

  if (!currentOfficial) {
    return <Navigate to="/officials" replace />;
  }

  if (requestedMatchId) {
    return <UmpireMatchScoring explicitMatchId={requestedMatchId} />;
  }

  return <Navigate to="/officials/dashboard" replace />;
};
