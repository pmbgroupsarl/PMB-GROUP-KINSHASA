import { ReactNode } from 'react';
import { usePmbStore } from '../lib/pmbStore';
import {
  exportCmsBundleAsJson,
  exportCmsOverviewAsCsv,
  exportLikesAsCsv,
  exportLikesAsPdf,
  isRecentlyCreatedOrUpdated,
  matchesBranchScope,
  resolveBranchesDisplay,
} from '../services/cmsService';

export function CmsProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useCms() {
  const store = usePmbStore();
  return {
    cms: store.cms,
    currentMember: store.currentMember,
    addBranchAnnouncement: store.addBranchAnnouncement,
    updateBranchAnnouncement: store.updateBranchAnnouncement,
    deleteBranchAnnouncement: store.deleteBranchAnnouncement,
    addNewsActu: store.addNewsActu,
    updateNewsActu: store.updateNewsActu,
    deleteNewsActu: store.deleteNewsActu,
    toggleNewsActuArchive: store.toggleNewsActuArchive,
    addDailySituation: store.addDailySituation,
    updateDailySituation: store.updateDailySituation,
    deleteDailySituation: store.deleteDailySituation,
    toggleDailySituationClosed: store.toggleDailySituationClosed,
    addLiveStream: store.addLiveStream,
    updateLiveStream: store.updateLiveStream,
    deleteLiveStream: store.deleteLiveStream,
    toggleLiveStreamEnabled: store.toggleLiveStreamEnabled,
    setLiveStreamStatus: store.setLiveStreamStatus,
    incrementLiveWatchClick: store.incrementLiveWatchClick,
    saveBranchSocialPages: store.saveBranchSocialPages,
    addM3uStream: store.addM3uStream,
    importM3uStreams: store.importM3uStreams,
    updateM3uStream: store.updateM3uStream,
    deleteM3uStream: store.deleteM3uStream,
    toggleM3uStreamActive: store.toggleM3uStreamActive,
    setM3uStreamStatus: store.setM3uStreamStatus,
    reorderM3uStream: store.reorderM3uStream,
    clearM3uStreams: store.clearM3uStreams,
    toggleCmsLike: store.toggleCmsLike,
    getLikesSummary: store.getLikesSummary,
    exportJson: () => exportCmsBundleAsJson(store.cms),
    exportOverviewCsv: () =>
      exportCmsOverviewAsCsv({
        announcements: store.cms.branchAnnouncements,
        situations: store.cms.dailySituations,
        likes: store.cms.likes,
      }),
    exportLikesCsv: () => exportLikesAsCsv(store.cms.likes),
    exportLikesPdf: () => exportLikesAsPdf({ likes: store.cms.likes }),
    matchesBranchScope,
    resolveBranchesDisplay,
    isRecentlyCreatedOrUpdated,
  };
}
