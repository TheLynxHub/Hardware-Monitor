import {ExtensionRendererApi} from '@lynx/plugins/extensions/types/api';
import {Fragment, useEffect} from 'react';
import {useDispatch} from 'react-redux';

import {HMONITOR_IPC_CONFIG_UPDATE, HMONITOR_IPC_GET_CONFIG} from '../../cross/constants';
import {MonitoringSettings} from '../../cross/types';
import {hmonitorActions} from '../state/hmonitorSlice';

/**
 * A provider component that listens for configuration updates from the main process
 * and syncs them with the Redux state. This is registered via LynxHub's `addCustomHook`.
 */
function ConfigProviderWrapper() {
  const dispatch = useDispatch();

  useEffect(() => {
    let isMounted = true;

    const handleConfigUpdate = (_: unknown, newConfig: MonitoringSettings) => {
      if (newConfig && isMounted) {
        dispatch(hmonitorActions.setConfig(newConfig));
      }
    };

    const clearListener = window.electron.ipcRenderer.on(HMONITOR_IPC_CONFIG_UPDATE, handleConfigUpdate);

    // Fetch current config on mount in case onMainWindowReady fired before this listener was registered
    window.electron.ipcRenderer
      .invoke(HMONITOR_IPC_GET_CONFIG)
      .then((currentConfig: MonitoringSettings) => {
        if (currentConfig && isMounted) {
          dispatch(hmonitorActions.setConfig(currentConfig));
        }
      })
      .catch(err => console.error('Failed to fetch initial hardware monitor config:', err));

    return () => {
      isMounted = false;
      clearListener();
    };
  }, [dispatch]);

  return <Fragment />;
}

export default function ConfigProvider(lynxAPI: ExtensionRendererApi) {
  lynxAPI.addCustomHook(ConfigProviderWrapper);
}
