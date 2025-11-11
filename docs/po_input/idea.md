### Mcp to Skills converter
The objective of this project is to create a plugin aiming to be able to convert a MCP into a claude code skill in order to spare tokens while using it. 


For this purpose here are the steps to follow : 
1. MCP Finder : Being able from a user input to find a MCP online or from a library. The user input can be correctly written or not the MCP Finder should find the MCP with the closest match if not correctly spelled (while asking for a confirmation if so).
2. MCP Installer : In order to install the found MCP locally an do all the setup.
3. MCP Translator : It's goal is to list all the tools given by the freshly installed MCP and be able to convert them creating a new plugin/skill.
4. Mcp Uninstaller: Uninstall the MCP and change the settings in order to use the new plugin created to use it instead. 