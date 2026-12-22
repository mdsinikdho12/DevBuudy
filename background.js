chrome.commands.onCommand.addListener(command => {
  if (command !== 'open-devbuddy') return;

  // Keep the legacy command for user-assigned shortcuts. Chrome handles
  // _execute_action itself, opening the popup without calling this listener.
  const openWindow = async () => {
    try {
      await chrome.windows.create({
        url: chrome.runtime.getURL('popup/popup.html'),
        type: 'popup',
        width: 380,
        height: 560,
        focused: true
      });
    } catch (error) {
      console.error('Could not open DevBuddy:', error);
    }
  };
  try {
    chrome.action.openPopup().catch(error => {
      console.warn('DevBuddy toolbar popup was unavailable:', error);
      openWindow();
    });
  } catch (error) {
    console.warn('DevBuddy toolbar popup was unavailable:', error);
    openWindow();
  }
});
